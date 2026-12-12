import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import type { Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// Relative asset URLs work both at the domain root (dev server, vite preview,
// Playwright smoke) and under the /planner/ sub-path of GitHub Pages. The app
// has no client-side router, so relative paths are safe.
const base = './';

// Content-Security-Policy is injected only into the production HTML: Vite's dev
// server relies on inline module scripts, so a meta tag in dev would break HMR.
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self' https://date.nager.at https://api.open-meteo.com",
  "object-src 'none'",
  "base-uri 'none'",
  "form-action 'none'",
].join('; ');

function securityMeta(): Plugin {
  return {
    name: 'planner-security-meta',
    apply: 'build',
    transformIndexHtml(html) {
      // The policy has to precede every script/link in <head> to apply to them.
      const meta = `<meta http-equiv="Content-Security-Policy" content="${CONTENT_SECURITY_POLICY}" />`;
      return html.replace('<head>', `<head>\n    ${meta}`);
    },
  };
}

export default defineConfig({
  base,
  plugins: [react(), tailwindcss(), securityMeta()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
});
