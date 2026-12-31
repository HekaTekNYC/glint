import test from 'node:test';
import assert from 'node:assert/strict';
import { readTrips, readAlerts, answer, nyClock } from '../netlify/functions/lib/good.mjs';
import { LINES } from '../netlify/functions/lib/good-data.mjs';
import handler from '../netlify/functions/good.mjs';
import { tripFeed, alertFeed, at } from './feed.mjs';

const NOW = Date.parse('2026-12-26T18:31:00Z') / 1000; // Saturday 1:31 pm in New York
const ask = (line, trips, alerts = [], now = NOW, madeAt = now) =>
  answer(line, readTrips(tripFeed(madeAt, trips)), alerts && readAlerts(alertFeed(now, alerts), now), now);
const good4 = (up) => [...at(NOW, '4', '631N', up), ...at(NOW, '4', '631S', [5, 13, 21, 29, 37])];

test('every line has 24 hours of normal service for each day type', () => {
  assert.equal(Object.keys(LINES).length, 24);
  for (const l of Object.values(LINES)) for (const s of l.stops) for (const d of s.dirs) {
    assert.equal(d.perHour.length, 3);
    d.perHour.forEach((h) => assert.match(h, /^[0-9a-z]{24}$/));
  }
});
test('No: the real 4 train gap from Dec 26', () => {
  const a = ask('4', good4([3.2, 22.7, 26.3, 27.8]));
  assert.equal(a.answer, 'no');
  assert.equal(a.why, '20-minute gap after the next train.');
});
test('Kinda: the real D train gap from Dec 26, with no MTA alert', () => {
  const a = ask('D', [...at(NOW, 'D', 'D17S', [3.9, 15.6, 24.4, 42.8, 61.8]), ...at(NOW, 'D', 'D17N', [4, 16, 28, 40])]);
  assert.equal(a.answer, 'kinda');
  assert.equal(a.why, 'Fine for the next 24 minutes. Then you wait 19 minutes.');
  assert.deepEqual(a.mta, []);
});
test('the other line on the platform is offered only when it beats the wait', () => {
  const five = (m) => at(NOW, '5', '631N', m);
  const a = ask('4', [...good4([3, 23, 31]), ...five([1, 6, 30])]);
  assert.equal(a.todo, 'If it goes your way, take the 5 from the same platform. One is 6 minutes away.');
  assert.equal(a.instead, true);
  assert.equal(ask('4', [...good4([3, 23, 31]), ...five([30])]).todo, 'Try to catch the one in 3 minutes.');
});
test('the card is about the worse direction and says how the other one is', () => {
  const a = ask('4', good4([3, 23, 31]));
  assert.equal(a.heading, 'Uptown 4 at Grand Central');
  assert.deepEqual(a.other, { label: 'Downtown', ok: true });
});
test('both directions come back as rows, and the headline uses the better one', () => {
  const a = ask('4', good4([3.2, 22.7, 26.3, 27.8]));
  assert.equal(a.answer, 'no');
  assert.equal(a.best.answer, 'yeah');
  assert.equal(a.best.direction, 'Downtown');
  assert.deepEqual(a.dirs.map((d) => [d.label, d.answer, d.usual]), [['Uptown', 'no', 8], ['Downtown', 'yeah', 8]]);
  assert.deepEqual(a.dirs[0].times, [3, 23, 26, 28]);
  assert.deepEqual(a.dirs[0].gaps, [[3, 23], [28, 90]]);
  assert.deepEqual(a.dirs[1].times, [5, 13, 21, 29]);
  assert.deepEqual(a.dirs[1].gaps, []);
});
test('a row lists every train in the next 30 minutes, at most 12', () => {
  const a = ask('4', good4(Array.from({ length: 20 }, (_, i) => 1 + i * 2)));
  assert.equal(a.dirs[0].times.length, 12);
  assert.ok(a.dirs[1].times.every((t) => t <= 30));
});
test('the feed time is returned', () => assert.equal(ask('4', good4([4, 12]), [], NOW, NOW - 90).feedAt, NOW - 90));
test('suspended makes every row a No', () => {
  const a = ask('4', good4([4, 12, 20, 28, 36]), [{ routes: ['4'], type: 'Suspended', text: 'No [4] service' }]);
  assert.deepEqual(a.dirs.map((d) => d.answer), ['no', 'no']);
});
test('Yeah: normal service', () => assert.equal(ask('4', good4([4, 12, 20, 28, 36])).answer, 'yeah'));
test('a long wait for the very next train counts', () => assert.match(ask('4', good4([19, 27, 35])).why, /next one is 19 minutes away/));
test('no trains listed when there should be some is a No', () => assert.equal(ask('4', at(NOW, '4', '631N', [4, 12, 20, 28])).answer, 'no'));
test('trains that end here are not counted', () => {
  const a = ask('4', [...good4([4, 12, 20, 28, 36]), { route: '4', stops: [['631N', NOW + 60]] }]);
  assert.deepEqual(a.times, [4, 12, 20, 28, 36]);
});
test('express trains count for their line', () => assert.equal(ask('6', [...at(NOW, '6X', '631N', [3, 9, 15, 21, 27, 33]), ...at(NOW, '6', '631S', [3, 9, 15, 21, 27, 33])]).answer, 'yeah'));
test('the B does not run on Saturday', () => assert.equal(ask('B', []).answer, 'off'));
test('the M is checked at Myrtle Av on weekends', () => assert.equal(ask('M', at(NOW, 'M', 'M11N', [3, 11, 19, 27, 35])).heading, 'Middle Village-bound M at Myrtle Av'));
test('an MTA delay alert makes it at least Kinda', () => {
  const a = ask('4', good4([4, 12, 20, 28, 36]), [{ routes: ['4'], type: 'Delays', text: 'Uptown [4][5] trains are delayed.' }]);
  assert.equal(a.answer, 'kinda');
  assert.equal(a.mta[0].text, 'Uptown 4/5 trains are delayed.');
});
test('planned work and other lines do not change the answer', () => {
  const a = ask('4', good4([4, 12, 20, 28, 36]), [
    { routes: ['4'], type: 'Planned - Stops Skipped', text: 'Woodlawn-bound [4] skips Burnside Av' },
    { routes: ['A'], type: 'Delays', text: '[A] delays' }, { routes: ['4'], type: 'Delays', text: 'over', end: NOW - 60 }]);
  assert.equal(a.answer, 'yeah');
  assert.deepEqual(a.mta, [{ text: 'Woodlawn-bound 4 skips Burnside Av', planned: true }]);
});
test('an alert is marked as the other direction only when it names that one alone', () => {
  const seven = [...at(NOW, '7', '723S', [7, 18, 23]), ...at(NOW, '7', '723N', [3, 8, 13, 18, 23, 28, 33])];
  const away = (text) => ask('7', seven, [{ routes: ['7'], type: 'Planned - Part Suspended', text }]).mtaAway;
  assert.equal(ask('7', seven).direction, 'Hudson Yards-bound');
  assert.equal(away('Flushing-bound [7] skips 74 St'), true);
  assert.equal(away('[7] trains skip 74 St'), false);
  assert.equal(away('Flushing-bound and Hudson Yards-bound [7] trains skip 74 St'), false);
  assert.equal(ask('7', seven).mtaAway, false);
});
test('suspended is a No', () => assert.equal(ask('4', good4([4, 12, 20, 28, 36]), [{ routes: ['4'], type: 'Suspended', text: 'No [4] service' }]).answer, 'no'));
test('missing alerts are not reported as "nothing"', () => assert.equal(ask('4', good4([4, 12, 20, 28, 36]), null).mta, null));
test('old data gives no answer', () => assert.equal(ask('4', good4([4, 12]), [], NOW, NOW - 600).ok, false));
test('a cut-off feed throws', () => assert.throws(() => readTrips(tripFeed(NOW, good4([4, 12])).slice(0, -5))));
test('holidays use the right timetable', () => {
  assert.deepEqual(nyClock(Date.parse('2027-01-01T17:00:00Z') / 1000), { hour: 12, day: 2 });
  assert.deepEqual(nyClock(Date.parse('2026-12-28T05:30:00Z') / 1000), { hour: 0, day: 0 });
});

test('the endpoint', async (t) => {
  const now = Math.floor(Date.now() / 1000), real = globalThis.fetch, urls = [];
  t.after(() => { globalThis.fetch = real; });
  t.mock.method(console, 'error', () => {});
  let broken = '';
  globalThis.fetch = async (u) => {
    urls.push(u);
    if (broken && u.includes(broken)) return new Response('', { status: 502 });
    return new Response(u.includes('alerts') ? alertFeed(now, []) : tripFeed(now, at(now, 'L', 'L03N', [2, 6])));
  };
  const call = (q, init) => handler(new Request(`http://x/api/good${q}`, init));
  let res = await call('?line=L');
  assert.equal(res.status, 200);
  assert.equal((await res.json()).line, 'L');
  assert.match(res.headers.get('Netlify-CDN-Cache-Control'), /s-maxage=20/);
  assert.ok(urls.every((u) => u.startsWith('https://routing.hekateknyc.com/mta/')));
  assert.equal((await call('?line=constructor')).status, 404);
  assert.equal((await call('')).status, 404);
  assert.equal((await call('?line=L', { method: 'POST' })).status, 405);
  broken = 'alerts';
  assert.equal((await (await call('?line=L')).json()).mta, null);
  broken = 'gtfs-l';
  res = await call('?line=L');
  assert.equal(res.status, 503);
  assert.equal(res.headers.get('Cache-Control'), 'no-store');
});
