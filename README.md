# Glint website

The public site for Glint, the NYC subway app by HekaTek LLC. Right now it's the beta waitlist page. Privacy, terms and support pages are stubs that must be filled in before launch.

- **Astro** static site, hosted on **Netlify**
- Sign-ups go through a Netlify Function (`netlify/functions/join.mjs`) into a `waitlist` table in the existing MT **Supabase** project
- Confirmation email is sent with **Resend**
- Page analytics through **Umami** (no cookies). No email addresses or commute details are sent to analytics.

The design is in the "MT Beta Sign-up Page" canvas (the `GlintV2-*` frames). The spec is `GLINT_LAUNCH_STRATEGY/proposed/2026-12-22-waitlist-site-and-email-revision.md` in the MT project.

## Run it locally

```
npm install
```

```
npm run dev
```

The form needs the Netlify Function. To test it locally, use the Netlify CLI (`netlify dev`) with a `.env` file (copy `.env.example`).

## Setup checklist (one time)

1. **Supabase:** apply `supabase/migrations/20261223000000_waitlist.sql` to the MT project. Row level security is on with no public policies, so only the server can read or write the table.
2. **Resend:** verify a sending subdomain (for example `mail.yourdomain`) and add the SPF, DKIM and DMARC records Resend gives you. Start DMARC at `p=none`.
3. **Umami:** create the website in Umami and copy the script URL and website ID.
4. **Netlify:** connect this repo and set the environment variables from `.env.example`:
   `SITE_URL`, `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `RESEND_API_KEY`, `EMAIL_FROM`, `EMAIL_REPLY_TO`, `MAILING_ADDRESS`, `PUBLIC_UMAMI_SRC`, `PUBLIC_UMAMI_WEBSITE_ID`.
   The service role key must never be in a `PUBLIC_` variable.

## Before the site goes public

- Final privacy policy, terms and support pages (`src/pages/privacy.astro`, `terms.astro`, `support.astro`)
- Domain chosen and `SITE_URL` set
- Business mailing address for the email footer
- MTA answer on using the route bullets
- Trademark check on the Glint name

## How the form works

- Required: email, phone (iPhone or Android), 1 to 3 lines (first one is the main line). Optional: when you ride, how you heard about us, news opt-in (unchecked by default).
- Errors show at the top and under each field, and nothing typed is lost.
- The button locks while sending, so a double click can't send twice.
- The same email signing up again gets the same success screen and no second email.
- A hidden field catches simple bots.
- After joining, people get a share link with their own `?ref=` code. Who referred whom is saved in `referred_by`.

## Umami events

`cta_click` (location), `waitlist_validation_failed`, `waitlist_submitted` (os, line_count, has_times, source, news), `waitlist_submit_failed`, `waitlist_share_copied`.
