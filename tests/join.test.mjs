import { test, beforeEach, afterEach } from 'node:test';
import assert from 'node:assert/strict';
import join, { config } from '../netlify/functions/join.mjs';
import { waitlistConfirmation } from '../netlify/functions/lib/emails.mjs';
import { NAME } from '../src/data/site.mjs';

const realFetch = globalThis.fetch, realError = console.error;
let calls, existing, mailStatus, dbDown;
const reply = (status, body) => new Response(body === undefined ? null : JSON.stringify(body), { status });

beforeEach(() => {
  Object.assign(process.env, {
    SUPABASE_URL: 'https://db.test', SUPABASE_SERVICE_ROLE_KEY: 'fake-key', RESEND_API_KEY: 'fake-key',
    EMAIL_FROM: 'Test <test@mail.test>', SITE_URL: 'https://site.test',
  });
  calls = []; existing = null; mailStatus = 200; dbDown = false;
  console.error = () => {};
  globalThis.fetch = async (url, init = {}) => {
    const method = init.method || 'GET';
    calls.push({ url: String(url), method, body: init.body });
    if (String(url).startsWith('https://api.resend.com')) return reply(mailStatus, {});
    if (dbDown) return reply(500, {});
    if (method === 'GET') return reply(200, existing ? [existing] : []);
    if (method === 'POST') return reply(201, [{ id: 'row1', ref_code: 'abc123', confirmation_sent_at: null }]);
    return reply(204);
  };
});
afterEach(() => { globalThis.fetch = realFetch; console.error = realError; });

const good = { email: 'Rider@Example.com', os: 'ios', lines: ['6', '4'], times: ['am'], news: false };
const post = (body) => join(new Request('https://site.test/api/join', { method: 'POST', body: JSON.stringify(body) }));
const mails = () => calls.filter((c) => c.url.includes('resend')).length;
const inserts = () => calls.filter((c) => c.method === 'POST' && c.url.includes('/waitlist')).length;

test('a new sign-up is saved and emailed once', async () => {
  const res = await post(good);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, shareUrl: 'https://site.test/?ref=abc123', emailFailed: false });
  assert.equal(inserts(), 1);
  assert.equal(mails(), 1);
  assert.equal(JSON.parse(calls.find((c) => c.method === 'POST').body).email, 'rider@example.com');
});

test('lines are saved and emailed in the order they were ranked', async () => {
  await post({ ...good, lines: ['L', '6', '4'] });
  const row = JSON.parse(calls.find((c) => c.method === 'POST' && c.url.includes('/waitlist')).body);
  assert.equal(row.primary_line, 'L');
  assert.deepEqual(row.other_lines, ['6', '4']);
  assert.ok(JSON.parse(calls.find((c) => c.url.includes('resend')).body).text.includes('Main line: L\nAlso rides: 6, 4\n'));
});

test('a failed email is reported, and the sign-up is still saved', async () => {
  mailStatus = 500;
  const res = await post(good);
  assert.equal(res.status, 200);
  assert.equal((await res.json()).emailFailed, true);
  assert.equal(inserts(), 1);
  assert.equal(calls.filter((c) => c.method === 'PATCH').length, 0);
});

test('missing email settings count as a failed email', async () => {
  delete process.env.RESEND_API_KEY;
  assert.equal((await (await post(good)).json()).emailFailed, true);
});

test('signing up again sends no second email and looks the same', async () => {
  existing = { id: 'row1', ref_code: 'abc123', confirmation_sent_at: '2026-12-28T00:00:00Z' };
  const res = await post(good);
  assert.deepEqual(await res.json(), { ok: true, shareUrl: 'https://site.test/?ref=abc123', emailFailed: false });
  assert.equal(mails(), 0);
  assert.equal(inserts(), 0);
});

test('signing up again sends the email if the first one never went out', async () => {
  existing = { id: 'row1', ref_code: 'abc123', confirmation_sent_at: null };
  await post(good);
  assert.equal(mails(), 1);
  assert.equal(inserts(), 0);
});

test('bad answers are refused before anything is saved', async () => {
  for (const bad of [{ email: 'nope' }, { os: 'windows' }, { lines: [] }, { lines: ['1', '2', '3', '4'] }, { lines: ['99'] }]) {
    assert.equal((await post({ ...good, ...bad })).status, 422);
  }
  assert.equal(calls.length, 0);
});

test('the hidden field catches a bot without saving or emailing', async () => {
  assert.equal((await post({ ...good, company: 'x' })).status, 200);
  assert.equal(calls.length, 0);
});

test('a database failure is a 500, not a false success', async () => {
  dbDown = true;
  assert.equal((await post(good)).status, 500);
  assert.equal(mails(), 0);
});

test('the sign-up limit is on, with the path Netlify needs', () => {
  assert.deepEqual(config, { path: '/api/join', rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] } });
});

test('the email uses the one app name and leaves no gap without a mailing address', () => {
  const m = waitlistConfirmation({ lines: ['6'], times: [], os: 'ios', shareUrl: 'https://s.test', mailingAddress: '', siteUrl: 'https://s.test' });
  assert.equal(m.subject, "You're on the list. No transfer required.");
  assert.ok(m.text.includes(`joined the ${NAME} beta waitlist`));
  assert.ok(m.text.endsWith('Hekatek LLC'));
  assert.ok(m.html.includes('Hekatek LLC</p>'));
  assert.ok(!m.html.includes('undefined') && !m.html.includes('${'));
});

test('every picture in the email is attached, and only those', () => {
  const m = waitlistConfirmation({ lines: ['6'], times: [], os: 'ios', shareUrl: 'https://s.test', mailingAddress: '', siteUrl: 'https://s.test' });
  const used = [...m.html.matchAll(/src="cid:([^"]+)"/g)].map((x) => x[1]).sort();
  assert.deepEqual(used, m.attachments.map((a) => a.content_id).sort());
  assert.ok(m.attachments.every((a) => a.content.length > 1000));
});

test('how often someone rides is saved and emailed', async () => {
  await post({ ...good, often: 'daily' });
  assert.equal(JSON.parse(calls.find((c) => c.method === 'POST' && c.url.includes('/waitlist')).body).ride_frequency, 'daily');
  assert.ok(JSON.parse(calls.find((c) => c.url.includes('resend')).body).text.includes('How often: Every day\n'));
});

test('a made-up answer for how often is dropped', async () => {
  await post({ ...good, often: 'hourly' });
  assert.equal('ride_frequency' in JSON.parse(calls.find((c) => c.method === 'POST' && c.url.includes('/waitlist')).body), false);
});

test('a sign-up still goes through before the ride_frequency column exists', async () => {
  const before = globalThis.fetch;
  globalThis.fetch = async (url, init = {}) => {
    if (init.method === 'POST' && init.body?.includes('ride_frequency')) { calls.push({ url: String(url), method: 'POST', body: init.body }); return reply(400, { code: 'PGRST204' }); }
    return before(url, init);
  };
  const res = await post({ ...good, often: 'daily' });
  assert.equal(res.status, 200);
  assert.equal(inserts(), 2);
  assert.equal(mails(), 1);
});
