// POST /api/join
// Saves a waitlist sign-up to Supabase and sends the confirmation email through Resend.
// No personal data is logged. Duplicate emails get the same success response.

import { randomBytes } from 'node:crypto';
import { waitlistConfirmation } from './lib/emails.mjs';

const LINES = new Set(['1','2','3','4','5','6','7','A','B','C','D','E','F','G','J','L','M','N','Q','R','S','W','Z','SIR','other']);
const TIMES = new Set(['am', 'pm', 'mid', 'late', 'wk', 'var']);
const OFTEN = new Set(['daily', 'most', 'some', 'less']);
const SOURCES = new Set(['reddit', 'instagram', 'tiktok', 'friend', 'community', 'search', 'other']);
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const json = (status, body) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' } });

const env = (k) => process.env[k] || '';
const clean = (v, max = 80) => (typeof v === 'string' && v.trim() ? v.trim().slice(0, max) : null);
const newRefCode = () => randomBytes(5).toString('base64url').toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 6).padEnd(6, '0');

function validate(b) {
  const email = typeof b.email === 'string' ? b.email.trim().toLowerCase() : '';
  if (!EMAIL_RE.test(email) || email.length > 254) return null;
  if (b.os !== 'ios' && b.os !== 'android') return null;
  const lines = Array.isArray(b.lines) ? [...new Set(b.lines)].filter((l) => LINES.has(l)) : [];
  if (lines.length < 1 || lines.length > 3) return null;
  let times = Array.isArray(b.times) ? [...new Set(b.times)].filter((t) => TIMES.has(t)) : [];
  if (times.includes('var')) times = ['var'];
  const source = SOURCES.has(b.source) ? b.source : null;
  const utm = b.utm && typeof b.utm === 'object' ? b.utm : {};
  return {
    email, os: b.os, lines, times, source,
    often: OFTEN.has(b.often) ? b.often : null,
    news: b.news === true,
    ref: clean(b.ref, 12),
    utm_source: clean(utm.utm_source), utm_medium: clean(utm.utm_medium), utm_campaign: clean(utm.utm_campaign),
  };
}

async function db(path, init = {}) {
  const res = await fetch(`${env('SUPABASE_URL')}/rest/v1/${path}`, {
    ...init,
    headers: {
      apikey: env('SUPABASE_SERVICE_ROLE_KEY'),
      Authorization: `Bearer ${env('SUPABASE_SERVICE_ROLE_KEY')}`,
      'Content-Type': 'application/json',
      ...(init.headers || {}),
    },
  });
  return res;
}

async function findByEmail(email) {
  const res = await db(`waitlist?select=id,ref_code,confirmation_sent_at&email=eq.${encodeURIComponent(email)}&limit=1`);
  if (!res.ok) throw new Error(`lookup ${res.status}`);
  const rows = await res.json();
  return rows[0] || null;
}

async function insert(d) {
  for (let attempt = 0; attempt < 3; attempt++) {
    const row = {
      email: d.email, os: d.os, primary_line: d.lines[0], other_lines: d.lines.slice(1),
      ride_times: d.times, source: d.source, news_opt_in: d.news, ref_code: newRefCode(),
      referred_by: d.ref, utm_source: d.utm_source, utm_medium: d.utm_medium, utm_campaign: d.utm_campaign,
    };
    const save = (r) => db('waitlist', { method: 'POST', headers: { Prefer: 'return=representation' }, body: JSON.stringify(r) });
    let res = await save(d.often ? { ...row, ride_frequency: d.often } : row);
    // If the database can't take the ride_frequency answer yet, save everything else rather than lose the sign-up
    if (res.status === 400 && d.often) {
      console.error('ride_frequency was not saved: run the ride_frequency migrations');
      res = await save(row);
    }
    if (res.ok) return (await res.json())[0];
    if (res.status === 409) {
      // Same email arrived at the same moment, or a ref code clash: check which.
      const existing = await findByEmail(d.email);
      if (existing) return { ...existing, existed: true };
      continue;
    }
    throw new Error(`insert ${res.status}`);
  }
  throw new Error('insert retries exhausted');
}

async function sendConfirmation(row, d, shareUrl) {
  if (!env('RESEND_API_KEY') || !env('EMAIL_FROM')) return false;
  const { subject, html, text, attachments } = waitlistConfirmation({
    lines: d.lines, often: d.often, times: d.times, os: d.os, shareUrl,
    mailingAddress: env('MAILING_ADDRESS'), siteUrl: env('SITE_URL'),
  });
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${env('RESEND_API_KEY')}`,
      'Content-Type': 'application/json',
      'Idempotency-Key': `waitlist-confirm-${row.id}`,
    },
    body: JSON.stringify({
      from: env('EMAIL_FROM'),
      to: [d.email],
      reply_to: env('EMAIL_REPLY_TO') || undefined,
      subject, html, text, attachments,
      tags: [{ name: 'type', value: 'waitlist_confirmation' }],
    }),
  });
  if (!res.ok) {
    console.error('resend failed', res.status);
    return false;
  }
  await db(`waitlist?id=eq.${row.id}`, { method: 'PATCH', body: JSON.stringify({ confirmation_sent_at: new Date().toISOString() }) });
  return true;
}

// Stops a script from filling the list or mailing strangers. Netlify answers 429 over the limit.
// Netlify only applies the limit when the path is set here, so /api/join has no redirect in netlify.toml.
export const config = {
  path: '/api/join',
  rateLimit: { windowLimit: 10, windowSize: 60, aggregateBy: ['ip', 'domain'] },
};

export default async (req) => {
  if (req.method !== 'POST') return json(405, { error: 'method_not_allowed' });
  if (!env('SUPABASE_URL') || !env('SUPABASE_SERVICE_ROLE_KEY')) {
    console.error('missing supabase env');
    return json(500, { error: 'not_configured' });
  }

  let body;
  try {
    body = await req.json();
  } catch {
    return json(400, { error: 'bad_json' });
  }

  const site = env('SITE_URL') || new URL(req.url).origin;

  // Honeypot: pretend it worked
  if (body.company) return json(200, { ok: true, shareUrl: site });

  const d = validate(body);
  if (!d) return json(422, { error: 'invalid' });

  try {
    let row = await findByEmail(d.email);
    if (!row) row = await insert(d);
    const shareUrl = `${site}/?ref=${row.ref_code}`;
    // Sent once per person. Someone whose first email failed gets it when they sign up again.
    let emailFailed = false;
    if (!row.existed && !row.confirmation_sent_at) {
      try { emailFailed = !(await sendConfirmation(row, d, shareUrl)); } catch (e) { emailFailed = true; console.error('email error', e.message); }
    }
    return json(200, { ok: true, shareUrl, emailFailed });
  } catch (e) {
    console.error('join error', e.message);
    return json(500, { error: 'server' });
  }
};
