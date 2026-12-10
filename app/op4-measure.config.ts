import { defineConfig } from '@playwright/test';

// op-4: `OP4_URL=<running vite preview> OP4_LABEL=<variant> npx playwright test -c op4-measure.config.ts` (a report, never part of CI). No web server of its own: the same tool measures main, #1129, #1257 and the op-4 variant.
const browserName = (process.env.PW_BROWSER as 'webkit' | 'chromium' | undefined) ?? 'webkit';
export default defineConfig({
  testDir: 'tools', testMatch: /op4-measure\.spec\.ts/, reporter: 'dot', timeout: 900_000, workers: 1, retries: 0,
  use: { browserName, launchOptions: browserName === 'chromium' && process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {} },
});
