// Waitlist confirmation email. Table layout and inline styles so it holds up in Gmail and Outlook.
// Light by default; Apple Mail and other clients that support it switch to the dark look.

import { NAME } from '../../../src/data/site.mjs';

const LINE_COLORS = {
  1: '#EE352E', 2: '#EE352E', 3: '#EE352E', 4: '#00933C', 5: '#00933C', 6: '#00933C', 7: '#B933AD',
  A: '#0039A6', C: '#0039A6', E: '#0039A6', SIR: '#0039A6', B: '#FF6319', D: '#FF6319', F: '#FF6319', M: '#FF6319',
  G: '#6CBE45', J: '#996633', Z: '#996633', L: '#A7A9AC', N: '#FCCC0A', Q: '#FCCC0A', R: '#FCCC0A', W: '#FCCC0A', S: '#808183',
};
const DARK_GLYPH = new Set(['L', 'N', 'Q', 'R', 'W']);
const TIME_LABELS = { am: 'Morning rush', pm: 'Evening rush', mid: 'Midday', late: 'Late night', wk: 'Weekends', var: 'Variable schedule' };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

function bullet(id) {
  if (id === 'other') return '<span style="font-weight:600;">Other</span>';
  const bg = LINE_COLORS[id] || '#64748B';
  const fg = DARK_GLYPH.has(id) ? '#000000' : '#FFFFFF';
  const w = id === 'SIR' ? 36 : 24;
  return `<span style="display:inline-block;min-width:${w}px;height:24px;line-height:24px;border-radius:12px;background:${bg};color:${fg};font-family:Helvetica,Arial,sans-serif;font-weight:700;font-size:${id === 'SIR' ? 11 : 13}px;text-align:center;vertical-align:middle;margin-right:4px;">${esc(id)}</span>`;
}

export function waitlistConfirmation({ lines, times, os, shareUrl, mailingAddress, siteUrl }) {
  const phone = os === 'ios' ? 'iPhone' : 'Android';
  const linesHtml = lines.map(bullet).join('');
  const ranked = lines.map((l, i) => `${['1st', '2nd', '3rd'][i]}: ${l === 'other' ? 'Other' : l}`).join(', ');
  const timesText = times.length ? times.map((t) => TIME_LABELS[t]).filter(Boolean).join(', ') : 'Not given';
  const P = 'margin:0 0 16px;font-size:16px;line-height:1.6;';

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>You're on the ${NAME} beta waitlist</title>
<style>
  @media (prefers-color-scheme: dark) {
    .bg { background:#0B1120 !important; }
    .card { background:#0f172a !important; background-image:linear-gradient(160deg,#0f172a 0%,#0B1120 25%,#1e1b4b 55%,#0f172a 100%) !important; border-color:rgba(255,255,255,0.14) !important; }
    .panel { background:rgba(255,255,255,0.06) !important; border-color:rgba(255,255,255,0.14) !important; }
    .t1 { color:#F8FAFC !important; } .t2 { color:#CBD5E1 !important; } .t3 { color:#A6B1C4 !important; }
    .acc, .acc a { color:#A5B4FC !important; }
    .divider { border-top-color:rgba(255,255,255,0.14) !important; }
  }
  @media (max-width: 480px) { .inner { padding:24px 20px !important; } }
</style></head>
<body style="margin:0;padding:0;">
<div style="display:none;max-height:0;overflow:hidden;">Thanks for helping us build a better subway experience for New York.</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="bg" style="background:#E2E8F0;">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="card" style="max-width:600px;background:#FFFFFF;background-image:linear-gradient(160deg,#FFFFFF 0%,#F1F5F9 45%,#EEF2FF 100%);border:1px solid #E2E8F0;border-radius:22px;">
<tr><td class="inner t1" style="padding:32px 36px;font-family:Inter,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#0F172A;">

<table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:22px;"><tr>
<td style="width:32px;height:32px;border-radius:9px;background:#6366f1;color:#FFFFFF;font-weight:800;font-size:15px;text-align:center;">${NAME[0]}</td>
<td class="t1" style="padding-left:10px;font-weight:700;font-size:16px;color:#0F172A;">${NAME} Beta</td></tr></table>

<h1 class="t1" style="margin:0 0 16px;font-size:28px;line-height:1.2;font-weight:800;color:#0F172A;">You're on the list!</h1>
<p class="t2" style="${P}color:#475569;">Thanks for helping us build a better subway experience for New York.</p>
<p class="t2" style="${P}color:#475569;">We're bringing riders into the ${NAME} beta in groups, so people who share a commute can benefit from each other's reports. Joining the waitlist doesn't guarantee a spot in the first group.</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="panel" style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;margin:0 0 16px;"><tr><td style="padding:18px;">
<p class="acc" style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:0.6px;color:#4F46E5;">WHAT HAPPENS NEXT</p>
<ol class="t2" style="margin:0;padding-left:20px;font-size:16px;line-height:1.6;color:#475569;">
<li>We review sign-ups and organize testing groups.</li>
<li>If you're picked for a group, we email your invitation and install steps.</li>
<li>Ride as you normally would, share what you actually see, and tell us what to fix.</li>
</ol></td></tr></table>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="panel" style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;margin:0 0 22px;"><tr><td style="padding:18px;">
<p class="acc" style="margin:0 0 10px;font-size:12px;font-weight:700;letter-spacing:0.6px;color:#4F46E5;">WHAT YOU TOLD US</p>
<p class="t1" style="margin:0 0 6px;font-size:16px;line-height:1.6;color:#0F172A;">${linesHtml} Lines you ride most: <strong>${esc(ranked)}</strong></p>
<p class="t1" style="margin:0 0 6px;font-size:16px;line-height:1.6;color:#0F172A;">Usually rides: <strong>${esc(timesText)}</strong></p>
<p class="t1" style="margin:0 0 10px;font-size:16px;line-height:1.6;color:#0F172A;">Phone: <strong>${phone}</strong></p>
<p class="t3" style="margin:0;font-size:14px;color:#525E73;">Need to change something? Just reply to this email.</p>
</td></tr></table>

<p class="t1" style="margin:0 0 8px;font-size:18px;font-weight:700;color:#0F172A;">Know someone who rides with you?</p>
<p class="t2" style="${P}color:#475569;">The more riders on the same lines, the more useful the reports become. Share the page so they can join for themselves.</p>
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 12px;"><tr><td style="border-radius:12px;background:#6366f1;">
<a href="${esc(shareUrl)}" style="display:inline-block;padding:16px 28px;font-weight:700;font-size:16px;color:#FFFFFF;text-decoration:none;border-radius:12px;">Share the sign-up page</a>
</td></tr></table>
<p class="t3" style="margin:0 0 22px;font-size:14px;color:#525E73;">Or copy this link: <span class="acc"><a href="${esc(shareUrl)}" style="color:#4F46E5;">${esc(shareUrl)}</a></span></p>

<p class="t2" style="${P}color:#475569;">Thanks for being part of ${NAME} from the beginning.</p>
<p class="t2" style="margin:0 0 24px;font-size:16px;line-height:1.6;color:#475569;">See you on the train,<br><strong class="t1" style="color:#0F172A;">Kat and Celeste</strong><br>Co-founders of ${NAME}</p>

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="divider" style="border-top:1px solid #E2E8F0;"><tr><td class="t3" style="padding-top:16px;font-size:13px;line-height:1.55;color:#525E73;">
${NAME} is independent and not affiliated with the MTA. It is not an emergency service. In an emergency, call 911.<br><br>
You're getting this because you joined the ${NAME} beta waitlist. We'll only email you about your spot or this list, unless you chose to get news too.<br><br>
Hekatek LLC${mailingAddress ? ` · ${esc(mailingAddress)}` : ''}<br>
<span class="acc"><a href="${esc(siteUrl)}/privacy" style="color:#4F46E5;">Privacy policy</a></span>
</td></tr></table>

</td></tr></table>
</td></tr></table>
</body></html>`;

  const text = `You're on the list!

Thanks for helping us build a better subway experience for New York.

We're bringing riders into the ${NAME} beta in groups, so people who share a commute can benefit from each other's reports. Joining the waitlist doesn't guarantee a spot in the first group.

WHAT HAPPENS NEXT
1. We review sign-ups and organize testing groups.
2. If you're picked for a group, we email your invitation and install steps.
3. Ride as you normally would, share what you actually see, and tell us what to fix.

WHAT YOU TOLD US
Lines you ride most: ${ranked}
Usually rides: ${timesText}
Phone: ${phone}
Need to change something? Just reply to this email.

Know someone who rides with you? Share the page so they can join for themselves:
${shareUrl}

See you on the train,
Kat and Celeste
Co-founders of ${NAME}

${NAME} is independent and not affiliated with the MTA. It is not an emergency service. In an emergency, call 911.
You're getting this because you joined the ${NAME} beta waitlist.
Hekatek LLC${mailingAddress ? ` · ${mailingAddress}` : ''}
Privacy policy: ${siteUrl}/privacy`;

  return { subject: `You're on the ${NAME} beta waitlist`, html, text };
}
