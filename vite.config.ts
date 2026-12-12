import { fileURLToPath } from 'node:url';
import { defineConfig, loadEnv } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative asset URLs work both at the domain root (dev server, vite preview,
// Playwright smoke) and under the /planner/ sub-path of GitHub Pages. The app
// has no client-side router, so relative paths are safe.
const base = './';

function securityMeta(policy: string): Plugin {
  return {
    name: 'planner-security-meta',
    apply: 'build',
    transformIndexHtml(html) {
      // The policy has to precede every script/link in <head> to apply to them.
      const meta = `<meta http-equiv="Content-Security-Policy" content="${policy}" />`;
      return html.replace('<head>', `<head>\n    ${meta}`);
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const supabaseUrl = (process.env.VITE_SUPABASE_URL ?? env.VITE_SUPABASE_URL ?? '').trim();
  let supabaseHost = '';
  if (supabaseUrl) {
    try {
      supabaseHost = new URL(supabaseUrl).host;
    } catch {
      throw new Error('VITE_SUPABASE_URL must be a valid https URL.');
    }
  }

  // Content-Security-Policy is injected only into the production HTML: Vite's
  // dev server relies on inline module scripts, so a meta tag in dev would
  // break HMR. Supabase REST/auth and Realtime websockets are allowed when the
  // cloud build has a project URL.
  const connectSrc = [
    "'self'",
    'https://date.nager.at',
    'https://api.open-meteo.com',
    ...(supabaseHost ? [`https://${supabaseHost}`, `wss://${supabaseHost}`] : []),
  ];
  const policy = [
    "default-src 'self'",
    "script-src 'self'",
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data:",
    "font-src 'self'",
    `connect-src ${connectSrc.join(' ')}`,
    "object-src 'none'",
    "base-uri 'none'",
    "form-action 'none'",
  ].join('; ');

  return {
    base,
    plugins: [react(), tailwindcss(), securityMeta(policy)],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
  };
});
