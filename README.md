# Glint website

The public site for Glint, the NYC subway app by Hekatek LLC. Right now it's the beta waitlist page. The privacy, terms and support pages are written and wait for both founders' approval.

- **Astro** static site, hosted on **Netlify**
- Sign-ups go through a Netlify Function (`netlify/functions/join.mjs`) into a `waitlist` table in the existing MT **Supabase** project
- Confirmation email is sent with **Resend**
- Page analytics through **Umami** (no cookies). No email addresses or commute details are sent to analytics.

The design is the V2 waitlist frames (`GLINT_Waitlist_Desktop` and `GLINT_Waitlist_Mobile`, Dark and Light). The earlier spec is `GLINT_LAUNCH_STRATEGY/proposed/2026-12-22-waitlist-site-and-email-revision.md` in the MT project.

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

Run `npm run launch-check`. It lists what's missing and never prints a setting's value.

- Both founders read the privacy, terms and support pages, then set `LEGAL_APPROVED` to true in `src/data/site.mjs`. Until then search engines are told to skip them.
- App name and support email final (`src/data/site.mjs`, the only place either one lives)
- Domain chosen and `SITE_URL` set
- Business mailing address, before any news email goes out
- MTA answer on using the route bullets
- Trademark check on the Glint name

## How the form works

- Required: email, phone (iPhone or Android), 1 to 3 lines, ranked (1st is `primary_line`, 2nd and 3rd are `other_lines` in order), how often you ride (`ride_frequency`: `daily`, `most`, `some` or `less`). Optional: when you ride, how you heard about us, news opt-in (unchecked by default).
- Errors show at the top and under each field, and nothing typed is lost.
- The button locks while sending, so a double click can't send twice.
- The same email signing up again gets the same success screen and no second email, unless the first one never went out.
- If the confirmation email fails, the success screen says so. The sign-up is still saved.
- One connection can send the form 10 times a minute. Netlify answers 429 after that, and the form asks the person to wait.
- A hidden field catches simple bots.
- After joining, people get a share link with their own `?ref=` code. Who referred whom is saved in `referred_by`.

## How many testers per line

Every sign-up lands in a bucket for its 1st, 2nd and 3rd choice line. In the Supabase SQL Editor:

```
select * from waitlist_line_counts;
```

`rank_1`, `rank_2` and `rank_3` count people who ranked that line 1st, 2nd or 3rd. `riders` is everyone who picked it at all, so one person can count on up to three lines. Add up `rank_1` to get the number of people. It counts only people still on the list as `waitlisted`. The view comes from `supabase/migrations/20261229000000_waitlist_line_counts.sql`, and only the server and the dashboard can read it.

## Umami events

`cta_click` (location), `waitlist_validation_failed`, `waitlist_submitted` (os, line_count, has_times, source, news), `waitlist_submit_failed`, `waitlist_share_copied`.

## "You good?" checker

The top of the home page. Someone picks a line and gets Yeah, Kinda or No.

- `GET /api/good?line=4` (`netlify/functions/good.mjs`) reads live trains and alerts from our own MTA relay (`routing.hekateknyc.com/mta/`), the same one the app uses. No keys needed.
- Everyone asking about the same line shares one answer for 20 seconds, so visitors don't hit the relay directly.
- It checks one main station per line, both directions, and shows the worse one. It compares the longest wait starting in the next 30 minutes with the normal wait for that hour. **Kinda** is 1.5 times normal (and at least 5 minutes more). **No** is 2 times normal (and at least 8 minutes more). An MTA delay alert makes it at least Kinda.
- "Opposite direction" shows on the MTA box only when every alert shown names the other direction and none names this one. "Read MTA details" opens the MTA's longer description.
- If the live data is more than 3 minutes old, it says "Can't tell" instead of guessing.
- Normal waits are in `netlify/functions/lib/good-data.mjs`, counted from the MTA timetable that ends May 15, 2027. Rebuild it when a new one comes out.
- Run the tests with `npm test`. It also works locally with plain `npm run dev`. (The sign-up form still needs `netlify dev`.)
- Umami events: `you_good_checked` (answer only, never the line) and `you_good_shared`.
