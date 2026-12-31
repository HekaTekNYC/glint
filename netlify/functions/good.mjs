// GET /api/good?line=4
// Answers "You good?" for one subway line. Reads the MTA's live feeds through our own relay
// (the same one the app uses), never from the MTA directly.
import { LINES, TIMETABLE_ENDS } from './lib/good-data.mjs';
import { readTrips, readAlerts, answer } from './lib/good.mjs';

const RELAY = 'https://routing.hekateknyc.com/mta/';

async function get(path) {
  const res = await fetch(RELAY + path, { signal: AbortSignal.timeout(8000) });
  if (!res.ok) throw new Error(`${path} ${res.status}`);
  return new Uint8Array(await res.arrayBuffer());
}

// Everyone asking about the same line shares one answer for 20 seconds, so a busy page doesn't swamp the relay.
const SHARED = {
  'Cache-Control': 'public, max-age=0, must-revalidate',
  'Netlify-CDN-Cache-Control': 'public, durable, s-maxage=20',
  'Netlify-Vary': 'query=line',
};
const json = (status, body, headers) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

export default async (req) => {
  if (req.method !== 'GET') return json(405, { ok: false }, { 'Cache-Control': 'no-store' });
  const id = new URL(req.url).searchParams.get('line') || '';
  if (!Object.hasOwn(LINES, id)) return json(404, { ok: false }, { 'Cache-Control': 'no-store' });
  try {
    const now = Math.floor(Date.now() / 1000);
    if (new Date().toISOString().slice(0, 10).replaceAll('-', '') > TIMETABLE_ENDS) console.warn('good: normal wait times are from an expired timetable, rebuild good-data.mjs');
    const [trips, alerts] = await Promise.all([
      get(`nyct/${LINES[id].feed}`).then(readTrips),
      get('camsys/subway-alerts').then((b) => readAlerts(b, now)).catch((e) => { console.error('alerts', e.message); return null; }),
    ]);
    const a = answer(id, trips, alerts, now);
    if (!a.ok) throw new Error('live data is out of date');
    return json(200, a, SHARED);
  } catch (e) {
    console.error('good error', id, e.message);
    return json(503, { ok: false }, { 'Cache-Control': 'no-store' });
  }
};
