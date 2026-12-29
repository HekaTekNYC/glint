import { defineConfig } from 'astro/config';

// Local only: lets `npm run dev` answer /api/good with the same function Netlify runs.
const localChecker = {
  name: 'local-you-good',
  hooks: {
    'astro:server:setup': ({ server }) => {
      server.middlewares.use('/api/good', async (req, res) => {
        const { default: handler } = await import('./netlify/functions/good.mjs');
        const out = await handler(new Request(new URL(req.originalUrl, 'http://localhost'), { method: req.method }));
        res.writeHead(out.status, Object.fromEntries(out.headers));
        res.end(await out.text());
      });
    },
  },
};

// Static site. The waitlist form and the "You good?" checker use Netlify Functions (netlify/functions).
export default defineConfig({
  devToolbar: { enabled: false },
  site: process.env.SITE_URL || 'https://example.invalid',
  output: 'static',
  build: { inlineStylesheets: 'auto' },
  integrations: [localChecker],
});
