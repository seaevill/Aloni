import { defineConfig } from '@playwright/test';

// QA review config (not part of the repo). Chromium only; WebKit runs only in CI.
// prod = production build on 127.0.0.1:4812 (service worker ON); live = e2e build (sync ON, mock backend) on 127.0.0.1:4813.
const exe = process.env.PW_CHROMIUM_PATH ?? '/usr/bin/google-chrome';
const device = { browserName: 'chromium' as const, launchOptions: { executablePath: exe }, viewport: { width: 375, height: 667 }, hasTouch: true, locale: 'el-GR', timezoneId: 'Europe/Athens' };
const SEEN = (origin: string) => ({ cookies: [], origins: [{ origin, localStorage: [{ name: 'onboarding_seen', value: '1' }] }] });

export default defineConfig({
  testDir: '.',
  timeout: 240_000,
  retries: 0,
  workers: 1,
  reporter: [['list']],
  expect: { timeout: 10_000 },
  outputDir: '../out/test-results',
  projects: [
    { name: 'prod', testMatch: /qa-prod-.*\.spec\.ts/, use: { ...device, baseURL: 'http://127.0.0.1:4812', storageState: SEEN('http://127.0.0.1:4812'), trace: 'off' } },
    { name: 'live', testMatch: /qa-live-.*\.spec\.ts/, use: { ...device, baseURL: 'http://127.0.0.1:4813', storageState: SEEN('http://127.0.0.1:4813'), trace: 'off' } },
  ],
});
