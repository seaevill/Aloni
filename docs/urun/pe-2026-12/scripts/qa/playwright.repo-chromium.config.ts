import { defineConfig } from '@playwright/test';

// The repo's own e2e config (app/playwright.config.ts), unchanged in substance, EXCEPT: Chromium (WebKit runs only in CI), and the «app» project on port 4816
// (port 4173 is taken on this machine by another build). The «live» project keeps 4174 (its mock backend URL is compiled in as localhost:4174/mock).
const WT = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/wt-qa/app';
const device = { browserName: 'chromium' as const, launchOptions: { executablePath: process.env.PW_CHROMIUM_PATH ?? '/usr/bin/google-chrome' }, viewport: { width: 375, height: 667 }, hasTouch: true };
const SEEN = (port: number) => ({ cookies: [], origins: [{ origin: `http://localhost:${port}`, localStorage: [{ name: 'onboarding_seen', value: '1' }] }] });

export default defineConfig({
  testDir: `${WT}/tests/e2e`,
  reporter: [['list'], ['json', { outputFile: '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/qa/out/repo-e2e.json' }]],
  timeout: 30_000,
  retries: 0,
  workers: 2,
  expect: { timeout: 10_000 },
  outputDir: '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/qa/out/repo-results',
  projects: [
    { name: 'app', testIgnore: /live-.*\.spec\.ts/, use: { ...device, locale: 'el-GR', baseURL: 'http://localhost:4816', storageState: SEEN(4816), trace: 'off' } },
    { name: 'live', testMatch: /live-.*\.spec\.ts/, use: { ...device, locale: 'el-GR', baseURL: 'http://localhost:4174', serviceWorkers: 'block', storageState: SEEN(4174), trace: 'off' } },
  ],
  webServer: [
    { command: 'npx vite preview --port 4816 --strictPort', cwd: WT, url: 'http://localhost:4816', reuseExistingServer: false, timeout: 120000 },
    { command: 'npx vite preview --outDir dist-e2e --port 4174 --strictPort', cwd: WT, url: 'http://localhost:4174', reuseExistingServer: false, timeout: 120000 },
  ],
});
