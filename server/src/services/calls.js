// Call recordings from the team's three phone systems. Each provider records the call itself (turn on
// automatic recording in its admin portal); this pulls the list of recordings every few minutes, keeps
// one Call per recording, and streams the audio from the provider when someone presses play.
//
// A provider is on when its keys are set on the server:
//   RingCentral   RINGCENTRAL_CLIENT_ID, RINGCENTRAL_CLIENT_SECRET, RINGCENTRAL_JWT  (JWT-auth app, ReadCallLog + ReadCallRecording)
//   Zoom Phone    ZOOM_ACCOUNT_ID, ZOOM_CLIENT_ID, ZOOM_CLIENT_SECRET                (Server-to-Server OAuth app, phone recording read scopes)
//   Vonage (VBC)  VONAGE_CLIENT_ID, VONAGE_CLIENT_SECRET, VONAGE_USERNAME, VONAGE_PASSWORD [, VONAGE_ACCOUNT_ID]
import { Call, phoneKey } from '../models/Call.js';
import { Setting } from '../models/User.js';

const env = process.env;
const SYNC_MINUTES = Number(env.CALL_SYNC_MINUTES ?? 10);
const FIRST_DAYS = 30; // how far back the first sync of a provider looks
const DAY = 86_400_000;

const basic = (id, secret) => `Basic ${Buffer.from(`${id}:${secret}`).toString('base64')}`;

async function getJson(url, init, what) {
  const res = await fetch(url, init);
  const text = await res.text();
  if (!res.ok) throw new Error(`${what}: ${res.status} ${text.slice(0, 300)}`);
  return text ? JSON.parse(text) : {};
}

/** Caches one access token per provider until a minute before it expires. */
function tokenCache(fetchToken) {
  let cached = null;
  return async () => {
    if (cached && cached.until > Date.now()) return cached.token;
    const { access_token: token, expires_in: ttl = 3600 } = await fetchToken();
    cached = { token, until: Date.now() + (ttl - 60) * 1000 };
    return token;
  };
}

const lower = (v) => String(v || '').toLowerCase();

// ---------- RingCentral: company call log, every call (audio '' when it was not recorded) ----------
// Zoom and Vonage below still pull recorded calls only.
const RC = env.RINGCENTRAL_SERVER || 'https://platform.ringcentral.com';
const rcToken = tokenCache(() =>
  getJson(
    `${RC}/restapi/oauth/token`,
    {
      method: 'POST',
      headers: { Authorization: basic(env.RINGCENTRAL_CLIENT_ID, env.RINGCENTRAL_CLIENT_SECRET), 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: env.RINGCENTRAL_JWT }),
    },
    'RingCentral sign-in',
  ),
);

const ringcentral = {
  label: 'RingCentral',
  configured: () => Boolean(env.RINGCENTRAL_CLIENT_ID && env.RINGCENTRAL_CLIENT_SECRET && env.RINGCENTRAL_JWT),
  token: rcToken,
  async list(since) {
    const out = [];
    let url = `${RC}/restapi/v1.0/account/~/call-log?${new URLSearchParams({ dateFrom: since.toISOString(), view: 'Simple', perPage: '1000' })}`;
    while (url) {
      const page = await getJson(url, { headers: { Authorization: `Bearer ${await rcToken()}` } }, 'RingCentral call log');
      for (const r of page.records || []) {
        const outbound = lower(r.direction) === 'outbound';
        out.push({ providerId: String(r.id), startedAt: r.startTime, duration: r.duration, direction: lower(r.direction), from: r.from?.phoneNumber, to: r.to?.phoneNumber, agent: (outbound ? r.from?.name : r.to?.name) || '', result: r.result || '', audio: r.recording?.contentUri || '' });
      }
      url = page.navigation?.nextPage?.uri || '';
    }
    return out;
  },
};

// ---------- Zoom Phone: account call recordings ----------
const zoomToken = tokenCache(() =>
  getJson(
    `https://zoom.us/oauth/token?${new URLSearchParams({ grant_type: 'account_credentials', account_id: env.ZOOM_ACCOUNT_ID || '' })}`,
    { method: 'POST', headers: { Authorization: basic(env.ZOOM_CLIENT_ID, env.ZOOM_CLIENT_SECRET) } },
    'Zoom sign-in',
  ),
);
const ymd = (d) => d.toISOString().slice(0, 10);

const zoom = {
  label: 'Zoom Phone',
  configured: () => Boolean(env.ZOOM_ACCOUNT_ID && env.ZOOM_CLIENT_ID && env.ZOOM_CLIENT_SECRET),
  token: zoomToken,
  async list(since) {
    const out = [];
    let next = '';
    do {
      const qs = new URLSearchParams({ from: ymd(since), to: ymd(new Date(Date.now() + DAY)), page_size: '300', ...(next ? { next_page_token: next } : {}) });
      const page = await getJson(`https://api.zoom.us/v2/phone/recordings?${qs}`, { headers: { Authorization: `Bearer ${await zoomToken()}` } }, 'Zoom recordings');
      for (const r of page.recordings || []) {
        if (!r.download_url) continue;
        out.push({ providerId: String(r.id), startedAt: r.date_time, duration: r.duration, direction: lower(r.direction), from: r.caller_number, to: r.callee_number, agent: r.owner?.name || '', audio: r.download_url });
      }
      next = page.next_page_token || '';
    } while (next);
    return out;
  },
};

// ---------- Vonage Business Communications: company call recordings ----------
// ponytail: field names below are from memory of the VBC Call Recording API, not checked against a live
// account; if the first sync logs "no recordings understood", compare with the logged sample and fix the mapping.
const VBC = 'https://api.vonage.com';
const vonageToken = tokenCache(() =>
  getJson(
    `${VBC}/token`,
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({ grant_type: 'password', username: env.VONAGE_USERNAME || '', password: env.VONAGE_PASSWORD || '', client_id: env.VONAGE_CLIENT_ID || '', client_secret: env.VONAGE_CLIENT_SECRET || '' }),
    },
    'Vonage sign-in',
  ),
);

const vonage = {
  label: 'Vonage',
  configured: () => Boolean(env.VONAGE_CLIENT_ID && env.VONAGE_CLIENT_SECRET && env.VONAGE_USERNAME && env.VONAGE_PASSWORD),
  token: vonageToken,
  async list(since) {
    const out = [];
    const account = env.VONAGE_ACCOUNT_ID || 'self';
    for (let page = 1; ; page += 1) {
      const qs = new URLSearchParams({ 'start:gte': since.toISOString(), page: String(page), page_size: '100' });
      const body = await getJson(`${VBC}/t/vbc.prod/call_recording/v1/api/accounts/${account}/company_call_recordings?${qs}`, { headers: { Authorization: `Bearer ${await vonageToken()}` } }, 'Vonage recordings');
      const items = body._embedded?.recordings || body._embedded?.company_call_recordings || body.recordings || [];
      for (const r of items) {
        const audio = r._links?.recording?.href || r._links?.download?.href || r.recording_url || '';
        const startedAt = r.start || r.start_time || r.created_at;
        if (!r.id || !audio || !startedAt) continue;
        out.push({ providerId: String(r.id), startedAt, duration: Number(r.duration) || 0, direction: lower(r.direction), from: r.from || r.caller_id_number || r.caller || '', to: r.to || r.callee || r.dialed_number || '', agent: r.user_name || r.extension || '', audio });
      }
      if (items.length && !out.length && page === 1) console.warn('[calls:vonage] no recordings understood; sample:', JSON.stringify(items[0]).slice(0, 500));
      const pages = body.total_page ?? body.page_count ?? (items.length < 100 ? page : page + 1);
      if (!items.length || page >= pages) break;
    }
    return out;
  },
};

export const PROVIDERS = { ringcentral, zoom, vonage };

// ---------- sync ----------
const stateKey = (p) => `calls:${p}`;

async function syncProvider(key) {
  const p = PROVIDERS[key];
  const prev = (await Setting.findOne({ key: stateKey(key) }).lean())?.value || {};
  const startedAt = new Date();
  // a day of overlap: a recording can show up some minutes after its call ended
  const since = prev.lastSync ? new Date(new Date(prev.lastSync).getTime() - DAY) : new Date(Date.now() - FIRST_DAYS * DAY);
  try {
    const calls = await p.list(since);
    if (calls.length) {
      await Call.bulkWrite(
        calls.map((c) => ({
          updateOne: {
            filter: { provider: key, providerId: c.providerId },
            update: { $set: { ...c, provider: key, startedAt: new Date(c.startedAt), from: c.from || '', to: c.to || '', numbers: [phoneKey(c.from), phoneKey(c.to)].filter(Boolean) } },
            upsert: true,
          },
        })),
        { ordered: false },
      );
    }
    const value = { lastSync: startedAt, lastError: '', lastCount: calls.length };
    await Setting.updateOne({ key: stateKey(key) }, { $set: { value } }, { upsert: true });
    return value;
  } catch (err) {
    console.error(`[calls:${key}] sync failed:`, err.message);
    const value = { ...prev, lastError: err.message, lastErrorAt: startedAt };
    await Setting.updateOne({ key: stateKey(key) }, { $set: { value } }, { upsert: true });
    return value;
  }
}

let running = null;
/** Pulls new recordings from every connected provider (one run at a time). */
export function syncCalls() {
  running ||= (async () => {
    for (const key of Object.keys(PROVIDERS)) if (PROVIDERS[key].configured()) await syncProvider(key);
  })().finally(() => (running = null));
  return running;
}

/** Which providers are connected and how their last sync went (for the "Call recordings" card). */
export async function callStatus() {
  const states = new Map((await Setting.find({ key: { $in: Object.keys(PROVIDERS).map(stateKey) } }).lean()).map((s) => [s.key, s.value || {}]));
  return Object.entries(PROVIDERS).map(([key, p]) => ({ key, label: p.label, configured: p.configured(), ...(states.get(stateKey(key)) || {}) }));
}

export function startCallSync() {
  if (!SYNC_MINUTES || !Object.values(PROVIDERS).some((p) => p.configured())) return;
  const first = setTimeout(() => syncCalls(), 40_000);
  first.unref?.();
  const timer = setInterval(() => syncCalls(), SYNC_MINUTES * 60 * 1000);
  timer.unref?.();
}
