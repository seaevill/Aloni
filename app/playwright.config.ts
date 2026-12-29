import { defineConfig } from '@playwright/test';
import { createHash } from 'node:crypto';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

// iPhone-width viewport (375 px) in WebKit, as required by CLAUDE.md.
// Default is WebKit (iPhone Safari engine). PW_BROWSER=chromium is only a local fallback
// for machines where the WebKit download is blocked; CI runs WebKit, plus the one «chromium» project below.
// Set PW_CHROMIUM_PATH if Chromium is not at Playwright's default location.
const browserName = (process.env.PW_BROWSER as 'webkit' | 'chromium' | undefined) ?? 'webkit';

const launch = browserName === 'chromium' && process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {};
const device = { browserName, launchOptions: launch, viewport: { width: 375, height: 667 }, hasTouch: true };

// hata-183: a fix that only engines other than WebKit get (scroll anchoring under the title bar) has to be run in one of them: these specs run in Chromium, always (CI's image has it), and not in «app».
const CHROMIUM_ONLY = /hata-183-.*\.spec\.ts/;
// hata-179 (title flicker) runs in BOTH: only an engine with scroll anchoring can show it, and only a non-WebKit one runs the bar's measuring.
const CHROMIUM_ALSO = /hata-179-.*\.spec\.ts/;
const chromium = { ...device, browserName: 'chromium' as const, launchOptions: process.env.PW_CHROMIUM_PATH ? { executablePath: process.env.PW_CHROMIUM_PATH } : {} };

// PORTS (q-4). Several agents work in parallel worktrees on one machine; with fixed ports a local run in worktree B silently tested the preview server of worktree A (stale numbers, false red/green evidence).
// CI (CI=true): exactly 4173 (app) and 4174 (live), as before, no reuse. Locally: a stable pair derived from THIS checkout's path (range 12000-31999, below the OS ephemeral range), so two worktrees get different ports,
// and a server is NEVER reused unless you opt in with PW_REUSE_SERVER=1 (then it is on you that it is this checkout's build). A busy port makes Playwright fail loudly («already used»), never test the other server.
// Override: E2E_APP_PORT / E2E_LIVE_PORT. Tests must take the port from baseURL, never hard-code it.
const derivedBase = 12000 + (createHash('sha1').update(dirname(fileURLToPath(import.meta.url))).digest().readUInt32BE(0) % 10000) * 2;
const envPort = (name: string, fallback: number) => (process.env[name] ? Number(process.env[name]) : fallback);
const APP_PORT = process.env.CI ? 4173 : envPort('E2E_APP_PORT', derivedBase);
const LIVE_PORT = process.env.CI ? 4174 : envPort('E2E_LIVE_PORT', derivedBase + 1);
const reuse = !process.env.CI && process.env.PW_REUSE_SERVER === '1';

// every existing test starts as a phone that has already seen the owner onboarding (design sprint D9); onboarding.spec.ts overrides this
const SEEN = (port: number) => ({ cookies: [], origins: [{ origin: `http://localhost:${port}`, localStorage: [{ name: 'onboarding_seen', value: '1' }] }] });

export default defineConfig({
  testDir: 'tests/e2e',
  reporter: process.env.CI ? [['list'], ['./tests/e2e/helpers/failure-context-reporter.ts']] : 'list',   // CI: the list, plus the page snapshot of every failed attempt in the log
  // The WebKit runner is slower than it was and a DIFFERENT single test failed on identical code in each run (2026-11-20): a failed test is retried ONCE in CI and reported as «flaky» (it is never hidden:
  // a deterministic failure fails twice), and the default 5 s for an expectation is doubled. Nothing is skipped or loosened in the tests themselves.
  timeout: process.env.CI ? 60_000 : 30_000,   // the CI runner (arm64) is slow: a test that took 30 s there failed on the clock, not on an assertion (hardening.spec, 2026-11-20)
  retries: process.env.CI ? 1 : 0,
  expect: { timeout: 10_000 },
  projects: [
    // the real build: the live features are OFF
    { name: 'app', testIgnore: [/live-.*\.spec\.ts/, CHROMIUM_ONLY], use: { ...device, locale: 'el-GR', baseURL: `http://localhost:${APP_PORT}`, storageState: SEEN(APP_PORT) } },
    // the e2e build (--mode e2e): sign-in, invitations, the worker's real screens and the sync are ON, against a MOCK backend answered by the tests themselves
    { name: 'live', testMatch: /live-.*\.spec\.ts/, use: { ...device, locale: 'el-GR', baseURL: `http://localhost:${LIVE_PORT}`, serviceWorkers: 'block', storageState: SEEN(LIVE_PORT) } }, // no service worker: the tests answer the mock backend themselves (WebKit does not route a request a service worker handled)
    { name: 'chromium', testMatch: [CHROMIUM_ONLY, CHROMIUM_ALSO], use: { ...chromium, locale: 'el-GR', baseURL: `http://localhost:${APP_PORT}`, storageState: SEEN(APP_PORT) } },
  ],
  // Both servers are `vite preview` of the SAME project (same root, config file and mode «production»): since vite 8.4 a second one exits with «Found another Vite preview process for this project … Pass --bypass-lock»
  // (ev-61, https://vite.dev/guide/cli#process-locks). `--bypass-lock` is the documented flag for «run alongside another Vite process for this project»; the two servers serve different folders on different ports on purpose.
  webServer: [
    { command: `VITE_DS_GALLERY=true npm run build && npx vite preview --port ${APP_PORT} --bypass-lock`, url: `http://localhost:${APP_PORT}`, reuseExistingServer: reuse, timeout: 120000 },
    { command: `npx vite build --mode e2e --outDir dist-e2e && npx vite preview --outDir dist-e2e --port ${LIVE_PORT} --bypass-lock`, url: `http://localhost:${LIVE_PORT}`, reuseExistingServer: reuse, timeout: 120000 },
  ],
});
