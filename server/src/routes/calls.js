// Calls for a profile: GET /api/calls?phones=+12125550100,2125550101 lists the calls (recorded or not)
// with any of those numbers (every profile asks with its own phone fields), /:id/audio streams one.
import { Readable } from 'node:stream';
import mongoose from 'mongoose';
import { Router } from 'express';
import { z } from 'zod';
import { HttpError } from '../lib/errors.js';
import { Call, phoneKey } from '../models/Call.js';
import { PROVIDERS, callStatus, syncCalls } from '../services/calls.js';

export const callsRouter = Router();

callsRouter.get('/', async (req, res) => {
  const { phones } = z.object({ phones: z.string().max(500).default('') }).parse(req.query);
  const keys = [...new Set(phones.split(',').map(phoneKey).filter(Boolean))];
  const [calls, providers] = await Promise.all([keys.length ? Call.find({ numbers: { $in: keys } }).sort({ startedAt: -1 }).limit(200).lean() : [], callStatus()]);
  res.json({ calls: calls.map(({ audio, ...c }) => ({ ...c, recorded: Boolean(audio) })), providers });
});

// For the badge beside every phone number in the tables: per number, which phone systems called it,
// how many calls, how many recorded, the last one. POST { phones: [...] } -> { [last 10 digits]: summary }.
callsRouter.post('/summary', async (req, res) => {
  const { phones } = z.object({ phones: z.array(z.string().max(40)).max(1000) }).parse(req.body);
  const keys = [...new Set(phones.map(phoneKey).filter(Boolean))];
  if (!keys.length) return res.json({});
  const rows = await Call.aggregate([
    { $match: { numbers: { $in: keys } } },
    { $unwind: '$numbers' },
    { $match: { numbers: { $in: keys } } },
    { $group: { _id: '$numbers', providers: { $addToSet: '$provider' }, calls: { $sum: 1 }, recorded: { $sum: { $cond: [{ $gt: ['$audio', ''] }, 1, 0] } }, last: { $max: '$startedAt' } } },
  ]);
  res.json(Object.fromEntries(rows.map(({ _id, ...r }) => [_id, r])));
});

// "Check for new": pulls recordings now instead of waiting for the next background sync.
callsRouter.post('/sync', async (req, res) => {
  await syncCalls();
  res.json({ providers: await callStatus() });
});

callsRouter.get('/:id/audio', async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw new HttpError(404, 'No such call');
  const call = await Call.findById(req.params.id).lean();
  const provider = call && PROVIDERS[call.provider];
  if (!call?.audio || !provider) throw new HttpError(404, 'No recording for this call');
  if (!provider.configured()) throw new HttpError(503, `${provider.label} is not connected on the server any more`);
  const upstream = await fetch(call.audio, { headers: { Authorization: `Bearer ${await provider.token()}` } });
  if (!upstream.ok || !upstream.body) throw new HttpError(502, `${provider.label} did not return the recording (${upstream.status}). It may have been deleted there.`);
  res.set('Content-Type', upstream.headers.get('content-type') || 'audio/mpeg');
  res.set('Cache-Control', 'private, max-age=3600');
  Readable.fromWeb(upstream.body).pipe(res);
});
