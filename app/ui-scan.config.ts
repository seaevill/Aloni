import { defineConfig } from '@playwright/test';

// ev-53: `npm run ui-scan` (a report, not a test; never part of CI). Same browser rule as playwright.config.ts: WebKit, or PW_BROWSER=chromium (+ PW_CHROMIUM_PATH) on a machine where WebKit cannot be downloaded.
// Ports: 7852 only, serving the finished build in dist/ (the npm script builds first); Playwright starts the server and stops it again when the run ends.
const browserName = (process.env.PW_BROWSER as 'webkit' | 'chromium' | undefined) ?? 'webkit';
const PORT = Number(process.env.UI_SCAN_PORT ?? 7852);

export default defineConfig({
  testDir: 'tools', testMatch: /ui-scan\.spec\.ts/, reporter: 'dot', timeout: 600_000, workers: 1, retries: 0,
  use: { browserName, launchOptions: browserName === 'chromium' && process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {}, baseURL: `http://localhost:${PORT}` },
  webServer: { command: `npx vite preview --port ${PORT} --strictPort --bypass-lock`, url: `http://localhost:${PORT}`, reuseExistingServer: false, timeout: 60_000 },
});
