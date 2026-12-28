// Run before the page goes public: npm run launch-check
// Names what's missing. It never prints a setting's value.
import { existsSync } from 'node:fs';
import { SUPPORT_EMAIL, LEGAL_APPROVED } from '../src/data/site.mjs';

const REQUIRED = ['SITE_URL', 'SUPABASE_URL', 'SUPABASE_SERVICE_ROLE_KEY', 'RESEND_API_KEY', 'EMAIL_FROM', 'EMAIL_REPLY_TO'];
const missing = REQUIRED.filter((k) => !process.env[k]).map((k) => `Setting not filled in: ${k}`);
if (process.env.SITE_URL && !process.env.SITE_URL.startsWith('https://')) missing.push('SITE_URL must start with https://');
if (Object.keys(process.env).some((k) => k.startsWith('PUBLIC_') && /SERVICE_ROLE|RESEND|SECRET/.test(k))) missing.push('A secret key has a PUBLIC_ name, which would put it on the page');
if (!SUPPORT_EMAIL) missing.push('SUPPORT_EMAIL is empty in src/data/site.mjs');
if (!LEGAL_APPROVED) missing.push('The privacy, terms and support pages are not approved in src/data/site.mjs');
if (!existsSync(new URL('../public/share.png', import.meta.url))) missing.push('public/share.png is missing');

if (missing.length) {
  console.log(`Not ready. ${missing.length} left:\n- ${missing.join('\n- ')}`);
  process.exit(1);
}
console.log('Ready to go public.');
