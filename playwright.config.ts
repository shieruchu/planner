import { readFileSync } from 'node:fs';
import { defineConfig } from '@playwright/test';

// Optional local testing secrets (demo accounts) are read from gitignored files;
// CI supplies the same variables from repository secrets.
for (const file of ['.env.test.local', '.env.local']) {
  try {
    for (const line of readFileSync(file, 'utf8').split('\n')) {
      const match = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*$/);
      if (!match) continue;
      const value = match[2].replace(/^['"]|['"]$/g, '');
      if (!process.env[match[1]] && value) process.env[match[1]] = value;
    }
  } catch {
    // The file is optional; Playwright still runs the guest smoke without it.
  }
}

// Local runs serve the built `dist/` through `vite preview`; CI sets E2E_BASE_URL
// to the deployed GitHub Pages URL and skips the local server.
const baseURL = process.env.E2E_BASE_URL ?? 'http://127.0.0.1:4173';

export default defineConfig({
  testDir: './e2e',
  fullyParallel: false,
  workers: 1,
  retries: process.env.CI ? 2 : 0,
  timeout: 30_000,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL,
    viewport: { width: 390, height: 844 },
    trace: 'on-first-retry',
    screenshot: 'only-on-failure',
  },
  webServer: process.env.E2E_BASE_URL
    ? undefined
    : {
        command: 'node node_modules/vite/bin/vite.js preview --host 127.0.0.1 --port 4173',
        url: 'http://127.0.0.1:4173',
        reuseExistingServer: !process.env.CI,
        timeout: 60_000,
      },
});
