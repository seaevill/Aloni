// Shared helpers for the evidence scripts. Mirrors app/tests/e2e/helpers (tabs.ts, demo.ts, clock.ts) without importing TS.
const path = require('path');
const S = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe';
const { chromium } = require(path.join(S, 'wt-evidence/node_modules/playwright'));
const PORT = Number(process.env.PE_PORT || 4821);
const BASE = `http://127.0.0.1:${PORT}`;
const EV = path.join(S, 'evidence');
const SHOTS = path.join(EV, 'shots');
// Simulated clock (Athens = UTC+2 in November): the e2e TEST_NOW is 2026-11-20T10:30:00Z = Fri 20 Nov 2026 12:30 Athens.
const CLOCKS = { noon: '2026-11-20T10:30:00Z', morning: '2026-11-20T05:00:00Z', evening: '2026-11-20T16:00:00Z' };

async function open({ clock = CLOCKS.noon, dsf = 1, locale = 'el-GR', height = 812, install = false } = {}) {
  const browser = await chromium.launch({ executablePath: process.env.PE_CHROME || '/usr/bin/google-chrome', headless: true });
  const context = await browser.newContext({
    viewport: { width: 375, height }, deviceScaleFactor: dsf, hasTouch: true, isMobile: false, locale, timezoneId: 'Europe/Athens',
    storageState: { cookies: [], origins: [{ origin: BASE, localStorage: [{ name: 'onboarding_seen', value: '1' }] }] },
  });
  const page = await context.newPage();
  const errors = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(`console: ${m.text()}`); });
  page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
  if (install) await page.clock.install({ time: new Date(clock) }); else await page.clock.setFixedTime(new Date(clock));
  await page.goto(BASE + '/');
  return { browser, context, page, errors };
}
const tab = (page, id) => (id === 'stock' ? openStock(page) : page.locator(`nav.tabs [data-tab="${id}"]`).click());
async function openStock(page) { await page.locator('nav.tabs [data-tab="more"]').click(); await page.getByTestId('open-stock').click(); }
async function openSettings(page) { await page.locator('nav.tabs [data-tab="more"]').click(); await page.getByTestId('open-settings').click(); }
async function loadSeason(page) {
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await page.getByText('Η επίδειξη φορτώθηκε.').waitFor();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('today-counts').waitFor();
  await page.waitForTimeout(1200);
}
async function loadClassic(page) {
  await openSettings(page);
  await page.getByTestId('demo-load').click();
  await page.getByTestId('demo-msg').waitFor();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('today-counts').waitFor();
  await page.waitForTimeout(1200);
}
async function setLang(page, code) { // EL | TR | EN | हिन्दी
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByRole('button', { name: code, exact: true }).first().click();
}
async function shot(page, name, full = false) { await page.screenshot({ path: path.join(SHOTS, name), fullPage: full }); return name; }
async function scrollTop(page) { await page.evaluate(() => window.scrollTo(0, 0)); }
module.exports = { S, BASE, EV, SHOTS, CLOCKS, open, tab, openStock, openSettings, loadSeason, loadClassic, setLang, shot, scrollTop, chromium };
