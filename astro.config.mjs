import { defineConfig } from 'astro/config';

// Static site. The waitlist form posts to a Netlify Function (netlify/functions/join.mjs).
export default defineConfig({
  site: process.env.SITE_URL || 'https://example.invalid',
  output: 'static',
  build: { inlineStylesheets: 'auto' },
});
