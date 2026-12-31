// Builds small GTFS-realtime feeds for tests
const v = (n) => { const o = []; while (n > 127) { o.push((n % 128) | 128); n = Math.floor(n / 128); } o.push(n); return o; };
const num = (id, n) => [...v(id * 8), ...v(n)];
const buf = (id, b) => [...v(id * 8 + 2), ...v(b.length), ...b];
const str = (id, s) => buf(id, [...new TextEncoder().encode(s)]);
const header = (at) => buf(1, [...str(1, '2.0'), ...num(3, at)]);

export const tripFeed = (at, trips) => new Uint8Array([
  ...header(at),
  ...trips.flatMap((t, i) => buf(2, [...str(1, String(i)), ...buf(3, [
    ...buf(1, [...str(1, `t${i}`), ...str(5, t.route)]),
    ...t.stops.flatMap(([id, when]) => buf(2, [...buf(2, num(2, when)), ...str(4, id)])),
  ])])),
]);
export const alertFeed = (at, alerts) => new Uint8Array([
  ...header(at),
  ...alerts.flatMap((a, i) => buf(2, [...str(1, `a${i}`), ...buf(5, [
    ...buf(1, [...num(1, a.start ?? at - 600), ...(a.end ? num(2, a.end) : [])]),
    ...a.routes.flatMap((r) => buf(5, str(2, r))),
    ...buf(10, buf(1, [...str(1, a.text), ...str(2, 'en')])),
    ...buf(1001, [...num(1, at), ...num(2, at), ...str(3, a.type)]),
  ])])),
]);
/** Trains on `route` leaving `stop` in the given minutes */
export const at = (now, route, stop, mins) => mins.map((m) => ({ route, stops: [[stop, now + m * 60], ['END', now + m * 60 + 900]] }));
