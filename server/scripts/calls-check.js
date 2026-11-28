// The provider connectors turn each provider's recording list into Calls (fake responses, no network, no DB).
// Usage (from server/):  node scripts/calls-check.js
import assert from 'node:assert/strict';
import { phoneKey } from '../src/models/Call.js';

Object.assign(process.env, { RINGCENTRAL_CLIENT_ID: 'a', RINGCENTRAL_CLIENT_SECRET: 'b', RINGCENTRAL_JWT: 'c', ZOOM_ACCOUNT_ID: 'z', ZOOM_CLIENT_ID: 'a', ZOOM_CLIENT_SECRET: 'b', VONAGE_CLIENT_ID: 'a', VONAGE_CLIENT_SECRET: 'b', VONAGE_USERNAME: 'u', VONAGE_PASSWORD: 'p' });
const pages = {
  'oauth/token': { access_token: 'T', expires_in: 3600 },
  'zoom.us/oauth': { access_token: 'T', expires_in: 3600 },
  'api.vonage.com/token': { access_token: 'T', expires_in: 3600 },
  'call-log?': { records: [{ id: 'r1', startTime: '2026-11-27T15:00:00Z', duration: 75, direction: 'Outbound', from: { phoneNumber: '+16465550100', name: 'Ash' }, to: { phoneNumber: '+1 (212) 555-0199' }, recording: { contentUri: 'https://media.ringcentral.com/x/content' } }, { id: 'r2', startTime: '2026-11-27T16:00:00Z', direction: 'Inbound', from: {}, to: {} }], navigation: { nextPage: { uri: 'https://platform.ringcentral.com/page2' } } },
  page2: { records: [{ id: 'r3', startTime: '2026-11-27T17:00:00Z', duration: 5, direction: 'Inbound', from: { phoneNumber: '2125550199' }, to: { phoneNumber: '+16465550100', name: 'Ash' }, recording: { contentUri: 'https://media.ringcentral.com/y/content' } }], navigation: {} },
  'phone/recordings': { recordings: [{ id: 'z1', date_time: '2026-11-27T18:00:00Z', duration: 30, direction: 'outbound', caller_number: '+16465550100', callee_number: '+12125550199', owner: { name: 'Ash' }, download_url: 'https://zoom.us/rec/z1' }], next_page_token: '' },
  company_call_recordings: { _embedded: { recordings: [{ id: 9, start: '2026-11-27T19:00:00Z', duration: '12', direction: 'Inbound', from: '12125550199', to: '16465550100', _links: { recording: { href: 'https://api.vonage.com/rec/9' } } }] }, total_page: 1 },
};
const seen = [];
globalThis.fetch = async (url, init) => {
  seen.push([String(url), init?.headers?.Authorization || '']);
  const hit = Object.keys(pages).find((k) => String(url).includes(k));
  assert.ok(hit, `unexpected fetch ${url}`);
  return new Response(JSON.stringify(pages[hit]), { status: 200 });
};
const { PROVIDERS } = await import('../src/services/calls.js');

assert.equal(phoneKey('+1 (212) 555-0199'), '2125550199');
assert.equal(phoneKey('555-0199'), '');

const since = new Date('2026-11-01T00:00:00Z');
const rc = await PROVIDERS.ringcentral.list(since);
assert.deepEqual(rc.map((c) => [c.providerId, c.direction, c.agent]), [['r1', 'outbound', 'Ash'], ['r3', 'inbound', 'Ash']], 'RingCentral: recorded calls only, both pages');
assert.ok(seen.some(([u, a]) => u.includes('call-log?') && u.includes('recordingType=All') && a === 'Bearer T'));
const zm = await PROVIDERS.zoom.list(since);
assert.deepEqual(zm.map((c) => [c.providerId, c.to, c.audio]), [['z1', '+12125550199', 'https://zoom.us/rec/z1']]);
const vg = await PROVIDERS.vonage.list(since);
assert.deepEqual(vg.map((c) => [c.providerId, c.from, c.duration]), [['9', '12125550199', 12]]);
assert.equal(phoneKey(vg[0].from), phoneKey(rc[0].to), 'the same customer matches across providers');
console.log('calls-check: ok');
