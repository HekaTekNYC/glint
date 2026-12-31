// Waitlist confirmation email. Table layout and inline styles so it holds up in Gmail and Outlook.
// Light by default; Apple Mail and other clients that support it switch to the dark look.

import { NAME, SUPPORT_EMAIL } from '../../../src/data/site.mjs';
import { LOGO, PATCH_LIGHT, PATCH_DARK } from './email-images.mjs';

const LINE_COLORS = {
  1: '#EE352E', 2: '#EE352E', 3: '#EE352E', 4: '#00933C', 5: '#00933C', 6: '#00933C', 7: '#B933AD',
  A: '#0039A6', C: '#0039A6', E: '#0039A6', SIR: '#0039A6', B: '#FF6319', D: '#FF6319', F: '#FF6319', M: '#FF6319',
  G: '#6CBE45', J: '#996633', Z: '#996633', L: '#A7A9AC', N: '#FCCC0A', Q: '#FCCC0A', R: '#FCCC0A', W: '#FCCC0A', S: '#808183',
};
const DARK_GLYPH = new Set(['L', 'N', 'Q', 'R', 'W']);
const TIME_LABELS = { am: 'Morning rush', pm: 'Evening rush', mid: 'Midday', late: 'Late night', wk: 'Weekends', var: 'Variable schedule' };

const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

// The app's square line tile.
function tile(id) {
  if (id === 'other') return 'Other';
  const bg = LINE_COLORS[id] || '#64748B';
  const fg = DARK_GLYPH.has(id) ? '#000000' : '#FFFFFF';
  const sir = id === 'SIR';
  return `<span style="display:inline-block;width:${sir ? 40 : 28}px;height:28px;line-height:28px;border-radius:5px;background:${bg};color:${fg};font-family:Helvetica,Arial,sans-serif;font-weight:700;font-size:${sir ? 13 : 17}px;text-align:center;vertical-align:middle;margin-right:6px;">${esc(id)}</span>`;
}

const picture = (name, content) => ({ filename: `${name}.png`, content, content_type: 'image/png', content_id: name });

export function waitlistConfirmation({ lines, times, os, shareUrl, mailingAddress, siteUrl }) {
  const phone = os === 'ios' ? 'iPhone' : 'Android';
  const [main, ...also] = lines;
  const word = (l) => (l === 'other' ? 'Other' : l);
  const timesText = times.length ? times.map((t) => TIME_LABELS[t]).filter(Boolean).join(', ') : 'Not given';
  const siteName = siteUrl.replace(/^https?:\/\//, '').replace(/\/$/, '');
  const company = `Hekatek LLC${mailingAddress ? ` · ${mailingAddress}` : ''}`;
  const subject = "You're on the list. No transfer required.";
  const preview = 'One step closer to knowing what the hell is happening with your train.';
  const why = `You're getting this because you joined the ${NAME} beta waitlist. We'll only email you about your spot or this list, unless you chose to get news too.`;
  const legal = `${NAME} is not made by the MTA and is not an emergency service. In an emergency, call 911.`;
  const unsubscribe = `mailto:${SUPPORT_EMAIL}?subject=Unsubscribe`;

  // One place for each repeated piece of markup.
  const p = (html, { size = 17, gap = 14, tone = 't2', color = '#475569' } = {}) =>
    `<p class="${tone}" style="margin:0 0 ${gap}px;font-size:${size}px;line-height:1.55;color:${color};">${html}</p>`;
  const strong = { tone: 't1', color: '#0F172A' };
  const h2 = (html, weight = 700) => `<h2 class="t1" style="margin:0 0 12px;font-size:18px;line-height:1.35;font-weight:${weight};color:#0F172A;">${html}</h2>`;
  const label = (html) => `<h2 class="acc" style="margin:0 0 14px;font-size:12px;line-height:1.4;font-weight:700;letter-spacing:0.6px;text-transform:uppercase;color:#4F46E5;">${html}</h2>`;
  const panel = (html) => `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="panel" style="background:#FFFFFF;border:1px solid #E2E8F0;border-radius:16px;margin:0 0 24px;"><tr><td style="padding:20px;">
${html}
</td></tr></table>`;
  const step = (n, html) => `<tr><td class="t1" width="38" valign="top" style="padding-bottom:10px;font-size:16px;line-height:1.5;font-weight:700;color:#0F172A;">${n}.</td><td class="t2" valign="top" style="padding-bottom:10px;font-size:16px;line-height:1.5;color:#475569;">${html}</td></tr>`;
  const answer = (name, html) => `<tr><td class="t2" width="122" valign="top" style="padding:3px 0;font-size:16px;line-height:28px;color:#475569;">${name}</td><td class="t1" valign="top" style="padding:3px 0;font-size:16px;line-height:28px;font-weight:600;color:#0F172A;">${html}</td></tr>`;
  const patch = (name) => `<img src="cid:${name}" width="176" alt="Founding Rider patch, ${NAME}" style="display:block;width:176px;height:auto;border:0;">`;

  const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light dark"><meta name="supported-color-schemes" content="light dark">
<title>${subject}</title>
<style>
  @media (prefers-color-scheme: dark) {
    .bg { background:#0B1120 !important; }
    .card { background:#0f172a !important; background-image:linear-gradient(160deg,#0f172a 0%,#0B1120 25%,#1e1b4b 55%,#0f172a 100%) !important; border-color:rgba(255,255,255,0.14) !important; }
    .panel { background:rgba(255,255,255,0.06) !important; border-color:rgba(255,255,255,0.14) !important; }
    .t1 { color:#F8FAFC !important; } .t2 { color:#CBD5E1 !important; }
    .acc, a.acc { color:#A5B4FC !important; }
    .divider { border-top-color:rgba(255,255,255,0.14) !important; }
    .patch-light { display:none !important; }
    .patch-dark { display:block !important; max-height:none !important; overflow:visible !important; }
  }
  @media (max-width: 520px) {
    .inner { padding:28px 20px !important; }
    .stack { display:block !important; width:100% !important; padding:0 !important; }
    .patch { padding-bottom:16px !important; }
  }
</style></head>
<body style="margin:0;padding:0;">
<div style="display:none;max-height:0;overflow:hidden;mso-hide:all;">${preview}</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="bg" style="background:#E2E8F0;">
<tr><td align="center" style="padding:28px 12px;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="card" style="max-width:680px;background:#FFFFFF;background-image:linear-gradient(160deg,#FFFFFF 0%,#F1F5F9 45%,#EEF2FF 100%);border:1px solid #E2E8F0;border-radius:20px;">
<tr><td class="inner t1" style="padding:36px 40px 32px;font-family:Inter,-apple-system,'Segoe UI',Roboto,Arial,sans-serif;color:#0F172A;">

<table role="presentation" cellpadding="0" cellspacing="0" style="margin-bottom:24px;"><tr>
<td><img src="cid:glint-logo" width="44" height="44" alt="" style="display:block;width:44px;height:44px;border:0;"></td>
<td class="t1" style="padding-left:10px;font-weight:700;font-size:18px;color:#0F172A;">${NAME} Beta</td></tr></table>

<h1 class="t1" style="margin:0 0 24px;font-size:32px;line-height:1.15;font-weight:800;color:#0F172A;">You're on the list!</h1>
${p('Look at that. Something related to the subway went exactly as planned.')}
${p(`We built ${NAME} because finding out your train is screwed <em>after</em> you've walked to the station is getting old.`)}
${p("With riders like you, we can give New Yorkers a better idea of what's actually happening before they leave the house.")}
${p("We're inviting beta testers in small groups, organized by subway line. That way, you'll have other riders on your line sharing and confirming reports from day one.")}
${p("Signing up doesn't guarantee a beta spot, but we'll keep you posted.", { gap: 24 })}

${panel(`${label('What happens next')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${step(1, 'We review sign-ups and group riders by subway line.')}
${step(2, "If you're selected, we'll email you an invitation and installation instructions.")}
${step(3, 'Ride like you normally do, report what you see and tell us what needs fixing.')}
</table>
<p class="t1" style="margin:8px 0 0;font-size:16px;line-height:1.5;font-weight:600;color:#0F172A;">No need to refresh your inbox every three minutes. We'll come to you.</p>`)}

${panel(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
<td class="stack patch" width="176" valign="middle" style="padding-right:20px;">
<div class="patch-light">${patch('patch-light')}</div>
<!--[if !mso]><!--><div class="patch-dark" style="display:none;max-height:0;overflow:hidden;">${patch('patch-dark')}</div><!--<![endif]-->
</td>
<td class="stack" valign="middle">
${h2('Earn your Founding Rider pass. Free.')}
${p('Finally, something you can earn just by putting up with your commute.', { size: 16, gap: 10 })}
${p(`Use ${NAME} on <strong>10 different days</strong> during the beta and submit <strong>5 reports or votes</strong> to earn your Founding Rider pass.`, { size: 16, gap: 10, ...strong })}
${p("You'll get a numbered founder badge, an exclusive avatar, early access and a vote on what we build next.", { size: 15, gap: 0 })}
</td></tr></table>`)}

${panel(`${label('What you told us')}
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:12px;">
${answer('Main line', tile(main))}
${also.length ? answer('Also rides', also.map(tile).join('')) : ''}
${answer('Usually rides', esc(timesText))}
${answer('Phone', phone)}
</table>
${p('Something look wrong? Just reply. We know a couple of people who can fix it.', { size: 14, gap: 0 })}`)}

${h2('Know someone who complains about your line as much as you do?')}
${p('Perfect. Send them our way.', { size: 16, gap: 12 })}
${p(`The more riders we have on your line, the more useful ${NAME} becomes for everyone.`, { size: 16, gap: 16 })}
<table role="presentation" cellpadding="0" cellspacing="0" style="margin:0 0 16px;"><tr><td style="border-radius:12px;background:#4F46E5;">
<a href="${esc(shareUrl)}" style="display:inline-block;padding:17px 38px;border-radius:12px;font-size:16px;line-height:20px;font-weight:700;color:#FFFFFF;text-decoration:none;">Share the sign-up page</a>
</td></tr></table>
${p('Or just text them:', { size: 15, gap: 4 })}
${p(`“Found a subway app that tells you if your train's screwed before you leave. Figured you'd appreciate that. <a class="acc" href="${esc(shareUrl)}" style="color:#4F46E5;font-weight:600;white-space:nowrap;">${esc(siteName)}</a>”`, { size: 15, gap: 24 })}

${h2('One question before you go.', 600)}
${p("What's the one thing you wish you knew about your commute before leaving the house?", { gap: 12 })}
${p('Hit reply. It goes directly to both of us, and we actually read these.', { gap: 24 })}

${p('See you on the train,')}
${p(`<strong class="t1" style="color:#0F172A;">Kat and Celeste</strong><br><span style="font-size:15px;">The two people responsible for ${NAME}.</span>`, { gap: 28 })}

<table role="presentation" width="100%" cellpadding="0" cellspacing="0" class="divider" style="border-top:1px solid #E2E8F0;"><tr><td style="padding-top:16px;">
${p(`${why} <a class="acc" href="${unsubscribe}" style="color:#4F46E5;">Unsubscribe</a>`, { size: 13, gap: 6 })}
${p(legal, { size: 13, gap: 6 })}
${p(esc(company), { size: 13, gap: 0 })}
</td></tr></table>

</td></tr></table>
</td></tr></table>
</body></html>`;

  const text = `You're on the list!

Look at that. Something related to the subway went exactly as planned.

We built ${NAME} because finding out your train is screwed after you've walked to the station is getting old.

With riders like you, we can give New Yorkers a better idea of what's actually happening before they leave the house.

We're inviting beta testers in small groups, organized by subway line. That way, you'll have other riders on your line sharing and confirming reports from day one.

Signing up doesn't guarantee a beta spot, but we'll keep you posted.

WHAT HAPPENS NEXT
1. We review sign-ups and group riders by subway line.
2. If you're selected, we'll email you an invitation and installation instructions.
3. Ride like you normally do, report what you see and tell us what needs fixing.
No need to refresh your inbox every three minutes. We'll come to you.

EARN YOUR FOUNDING RIDER PASS. FREE.
Finally, something you can earn just by putting up with your commute.
Use ${NAME} on 10 different days during the beta and submit 5 reports or votes to earn your Founding Rider pass.
You'll get a numbered founder badge, an exclusive avatar, early access and a vote on what we build next.

WHAT YOU TOLD US
Main line: ${word(main)}
${also.length ? `Also rides: ${also.map(word).join(', ')}\n` : ''}Usually rides: ${timesText}
Phone: ${phone}
Something look wrong? Just reply. We know a couple of people who can fix it.

KNOW SOMEONE WHO COMPLAINS ABOUT YOUR LINE AS MUCH AS YOU DO?
Perfect. Send them our way.
The more riders we have on your line, the more useful ${NAME} becomes for everyone.
Share the sign-up page: ${shareUrl}

ONE QUESTION BEFORE YOU GO.
What's the one thing you wish you knew about your commute before leaving the house?
Hit reply. It goes directly to both of us, and we actually read these.

See you on the train,
Kat and Celeste
The two people responsible for ${NAME}.

${why}
To unsubscribe, email ${SUPPORT_EMAIL} with the subject "Unsubscribe".
${legal}
${company}`;

  const attachments = [picture('glint-logo', LOGO), picture('patch-light', PATCH_LIGHT), picture('patch-dark', PATCH_DARK)];
  return { subject, html, text, attachments };
}
