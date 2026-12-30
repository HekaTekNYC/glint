// Works out the "You good?" answer for one line from the MTA's live feeds.
// Pure functions: no network, no environment. Tested in tests/good.test.mjs.
import { LINES, HOLIDAYS } from './good-data.mjs';

const STALE_SEC = 180;      // older than this and we say we can't tell
const LOOK_AHEAD_MIN = 90;
const GAP_STARTS_BY_MIN = 30; // only judge waits that affect someone leaving soon
const ROW_MIN = 30;         // each direction's row covers the next half hour
const ROW_MAX_TRAINS = 12;
const SLOW_GAP = 1.5;       // a wait this many times the usual one is drawn as a gap
const WORDS = ['yeah', 'kinda', 'no'];

// ---- Protobuf reader: just enough for GTFS-realtime ----
function fields(b) {
  const out = [];
  let p = 0;
  const varint = () => {
    let v = 0, m = 1, c;
    do {
      if (p >= b.length) throw new Error('truncated feed');
      c = b[p++]; v += (c & 127) * m; m *= 128;
    } while (c & 128);
    return v;
  };
  while (p < b.length) {
    const key = varint(), id = Math.floor(key / 8), wire = key % 8;
    if (wire === 0) out.push([id, varint()]);
    else if (wire === 2) {
      const n = varint();
      if (p + n > b.length) throw new Error('truncated feed');
      out.push([id, b.subarray(p, p + n)]); p += n;
    } else if (wire === 1) p += 8;
    else if (wire === 5) p += 4;
    else throw new Error('bad feed');
  }
  return out;
}
const one = (m, id) => m.find((f) => f[0] === id)?.[1];
const all = (m, id) => m.filter((f) => f[0] === id).map((f) => f[1]);
const utf8 = new TextDecoder();
const str = (v) => (v instanceof Uint8Array ? utf8.decode(v) : '');
const sub = (m, id) => { const v = one(m, id); return v instanceof Uint8Array ? fields(v) : null; };

/** { madeAt, trips: [{ route, stops: [{ id, at }] }] } */
export function readTrips(bytes) {
  const feed = fields(bytes);
  const trips = [];
  for (const e of all(feed, 2)) {
    const tu = sub(fields(e), 3);
    const trip = tu && sub(tu, 1);
    if (!trip) continue;
    const stops = all(tu, 2).map((s) => {
      const f = fields(s);
      const when = sub(f, 3) || sub(f, 2); // departure, or arrival if there's none
      return { id: str(one(f, 4)), at: when ? one(when, 2) || 0 : 0 };
    });
    trips.push({ route: str(one(trip, 5)), stops });
  }
  return { madeAt: one(sub(feed, 1) || [], 3) || 0, trips };
}

/** [{ routes, type, text }] for alerts that are active at `now` */
export function readAlerts(bytes, now) {
  const out = [];
  for (const e of all(fields(bytes), 2)) {
    const a = sub(fields(e), 5);
    if (!a) continue;
    const periods = all(a, 1).map(fields);
    if (periods.length && !periods.some((p) => (one(p, 1) || 0) <= now && (!one(p, 2) || one(p, 2) >= now))) continue;
    const routes = [...new Set(all(a, 5).map((s) => str(one(fields(s), 2))).filter(Boolean))];
    const english = (id) => {
      const texts = all(sub(a, id) || [], 1).map(fields).map((t) => ({ text: str(one(t, 1)), lang: str(one(t, 2)) }));
      return (texts.find((t) => t.lang === 'en') || texts.find((t) => !t.lang) || (id === 10 && texts[0]))?.text || '';
    };
    const plain = (t) => t.replace(/\]\s*\[/g, '/').replace(/[[\]]/g, '');
    const text = english(10), details = english(11); // the headline, and the MTA's longer description if there is one
    out.push({ routes, type: str(one(sub(a, 1001) || [], 3)), text: plain(text).replace(/\s+/g, ' ').trim(),
      details: plain(details).replace(/[^\S\n]+/g, ' ').replace(/\s*\n\s*/g, '\n').trim() });
  }
  return out;
}

/** New York hour, day type (0 weekday, 1 Saturday, 2 Sunday) at a unix time */
export function nyClock(sec) {
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone: 'America/New_York', hourCycle: 'h23', weekday: 'short', year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit',
  }).formatToParts(new Date(sec * 1000)).map((x) => [x.type, x.value]));
  const day = HOLIDAYS[p.year + p.month + p.day] ?? (p.weekday === 'Sat' ? 1 : p.weekday === 'Sun' ? 2 : 0);
  return { hour: Number(p.hour), day };
}

function usualMinutes(dir, now) {
  // Average this hour and the next, so the turn of the hour isn't a cliff
  const counts = [now, now + 3600].map((t) => { const c = nyClock(t); return parseInt(dir.perHour[c.day][c.hour], 36); });
  if (counts[0] === 0) return null;
  const running = counts.filter(Boolean);
  return 60 / (running.reduce((a, b) => a + b, 0) / running.length);
}

function checkDirection(dir, ids, trips, now) {
  const times = [];
  for (const t of trips) {
    if (!ids.includes(t.route)) continue;
    const i = t.stops.findIndex((s) => s.id === dir.stop);
    if (i < 0 || i === t.stops.length - 1) continue; // doesn't stop here, or ends here
    const min = (t.stops[i].at - now) / 60;
    if (min >= 0 && min <= LOOK_AHEAD_MIN) times.push(min);
  }
  times.sort((a, b) => a - b);
  const usual = usualMinutes(dir, now);
  const kindaAt = Math.max(1.5 * usual, usual + 5), noAt = Math.max(2 * usual, usual + 8);
  let worst = null;
  const gaps = [];
  times.forEach((t, i) => {
    const from = i ? times[i - 1] : 0, wait = t - from;
    if (usual === null || from > GAP_STARTS_BY_MIN || wait < kindaAt) return;
    const g = { from: i ? i - 1 : -1, wait, level: wait >= noAt ? 2 : 1 };
    gaps.push(g);
    if (!worst || g.level > worst.level) worst = g; // the first one wins a tie
  });
  const missing = usual !== null && times.length === 0;
  return { dir, usual, times, gaps, worst, missing, level: missing ? 2 : worst ? worst.level : 0 };
}

const mins = (n) => `${n} minute${n === 1 ? '' : 's'}`;
const REAL_TIME = (a) => !/^planned|station notice|extra service/i.test(a.type);

// Lines that leave from the same platform, in the same direction, at the station we check
const SAME_PLATFORM = { 2: '3', 3: '2', 4: '5', 5: '4', A: 'C', C: 'A', B: 'D', D: 'B', F: 'M', M: 'F', N: 'Q', Q: 'N', R: 'W', W: 'R', J: 'Z', Z: 'J' };

const heading = (lineId, dir, station) =>
  lineId === 'S' ? `42 St Shuttle ${dir.label.replace(/^To/, 'to')}` : `${dir.label} ${lineId} at ${station}`;

/** True only when an alert names the other direction and never this one */
const onlyAbout = (text, other, shown) => {
  const t = text.toLowerCase();
  return t.includes(other.toLowerCase()) && !t.includes(shown.toLowerCase()) && !/both directions/.test(t);
};

/** A train on the sister line that comes before the long wait is over */
function otherTrain(lineId, check, trips, now) {
  const id = SAME_PLATFORM[lineId], line = LINES[id];
  const dir = line?.stops.flatMap((s) => s.dirs).find((d) => d.stop === check.dir.stop);
  if (!dir) return null;
  const until = check.missing ? LOOK_AHEAD_MIN : check.times[check.worst.from + 1];
  const from = check.missing || check.worst.from < 0 ? 0 : check.times[check.worst.from];
  const at = checkDirection(dir, line.ids, trips, now).times.find((t) => t > Math.max(from, 1) && t < until - 1);
  return at === undefined ? null : { id, at: Math.round(at) };
}

/** One direction's row: trains in the next half hour, and the waits that run long as [from, to] minutes */
function row(c, suspended) {
  const gaps = c.usual === null ? [] : [0, ...c.times].flatMap((from, i, all) => {
    const to = all[i + 1] ?? LOOK_AHEAD_MIN;
    return from < ROW_MIN && to - from > SLOW_GAP * c.usual ? [[Math.round(from), Math.round(to)]] : [];
  });
  return {
    label: c.dir.label,
    answer: WORDS[suspended ? 2 : c.level],
    times: c.times.filter((t) => t <= ROW_MIN).slice(0, ROW_MAX_TRAINS).map(Math.round),
    gaps,
    usual: c.usual === null ? null : Math.round(c.usual),
  };
}

/** The answer and its explanation for one direction */
function verdict(lineId, c, live, trips, now) {
  const at = c.times.map(Math.round);
  const suspended = live.some((a) => /^(suspended|no .*service)/i.test(a.type));
  const delayed = live.some((a) => /delay|suspend|slow|reduced/i.test(a.type) || /delay/i.test(a.text));
  let level = c.level, why, todo, instead = false;

  if (suspended) { level = 2; why = 'The MTA says service is suspended.'; todo = 'Pick another line.'; instead = true; }
  else if (c.level) {
    const i = c.missing ? null : c.worst.from;
    if (c.missing) { why = 'No trains listed here for the next hour and a half.'; todo = 'Pick another line.'; }
    else if (i < 0) { why = `The next one is ${mins(at[0])} away.`; todo = 'Give yourself extra time.'; }
    else if (i === 0) { why = `${at[1] - at[0]}-minute gap after the next train.`; todo = `Try to catch the one in ${mins(at[0])}.`; }
    else { why = `Fine for the next ${mins(at[i])}. Then you wait ${mins(at[i + 1] - at[i])}.`; todo = `Catch one in the next ${mins(at[i])}.`; }
    const swap = otherTrain(lineId, c, trips, now);
    if (swap) { todo = `If it goes your way, take the ${swap.id} from the same platform. One is ${mins(swap.at)} away.`; instead = true; }
  } else if (delayed) { level = 1; why = 'The MTA says delays, but trains here look close to normal.'; todo = 'Read the alert above to see if it affects your part of the line.'; }
  else {
    const every = at.length > 1 ? Math.max(1, Math.round((c.times.at(-1) - c.times[0]) / (at.length - 1))) : null;
    why = every ? `A train about every ${mins(every)}. Go.` : 'Running like normal. Go.';
    todo = 'Take it. This one is working.';
  }
  return { level, why, todo, instead, suspended };
}

/** The answer the page shows. Returns { ok: false } when the live data can't be trusted. */
export function answer(lineId, feed, alerts, now) {
  const line = LINES[lineId];
  if (!line || now - feed.madeAt > STALE_SEC) return { ok: false };

  const place = line.stops.find((s) => s.dirs.some((d) => usualMinutes(d, now) !== null)) || line.stops[0];
  const checks = place.dirs.map((d) => checkDirection(d, line.ids, feed.trips, now)).filter((c) => c.usual !== null || c.times.length);
  // null = we couldn't get the alerts. That must never read as "the MTA says nothing".
  const mine = alerts && alerts.filter((a) => a.routes.some((r) => line.ids.includes(r)) && !/station notice/i.test(a.type));
  const live = mine ? mine.filter(REAL_TIME) : [];
  const mta = mine && (live.length ? live : mine).slice(0, 2).map((a) => ({ text: a.text, planned: !REAL_TIME(a), ...(a.details && { details: a.details }) }));
  const base = { ok: true, line: lineId, mta, checkedAt: now, feedAt: feed.madeAt };

  if (!checks.length) {
    return { ...base, answer: 'off', heading: `${lineId === 'S' ? '42 St Shuttle' : `${lineId} train`}`, why: "It isn't scheduled right now.", todo: 'Pick another line.' };
  }

  // The top-level answer is the worse direction. `best` is the better one, for the headline.
  const c = checks.reduce((a, b) => (b.level > a.level ? b : a));
  const good = checks.reduce((a, b) => (b.level < a.level ? b : a));
  const other = checks.find((x) => x !== c);
  const at = c.times.map(Math.round);
  const { level, why, todo, instead, suspended } = verdict(lineId, c, live, feed.trips, now);
  const b = verdict(lineId, good, live, feed.trips, now);

  const shown = c.worst ? Math.max(5, c.worst.from + 2) : 6;
  return {
    ...base,
    answer: WORDS[level],
    heading: heading(lineId, c.dir, place.name),
    station: place.name,
    direction: c.dir.label,
    mtaAway: Boolean(other && mta?.length && mta.every((a) => onlyAbout(a.text, other.dir.label, c.dir.label))),
    why, todo, instead,
    times: at.slice(0, shown),
    gaps: c.gaps.map((g) => g.from).filter((from) => from + 1 < shown),
    usual: c.usual === null ? null : Math.round(c.usual),
    other: other ? { label: other.dir.label, ok: other.level === 0 } : null,
    best: { answer: WORDS[b.level], heading: heading(lineId, good.dir, place.name), direction: good.dir.label, why: b.why, todo: b.todo, instead: b.instead },
    rowMin: ROW_MIN,
    dirs: checks.map((x) => row(x, suspended)),
  };
}
