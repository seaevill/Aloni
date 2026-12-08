import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { compare, SUBJECTS, violationKey, type FirstScreenFile } from '../helpers/first-screen';
import { loadDemoAndSettle } from './helpers/demo';

// dv-29, the first-screen contract: on Σήμερα in the full-season Demo, at 320/375/390/430 × 812 px, in el/tr/en, at 07:00, 12:30 and 18:00 (Athens), every REI line, the unknown-wait line, the held/unknown count,
// the first free cut row, the order gap and the first job lie inside the first screen, above the tab bar. What is not true today is in tests/fixtures/first-screen.json («known»); that list may only shrink.
test.use({ viewport: { width: 375, height: 812 } });
const FILE = JSON.parse(readFileSync(new URL('../fixtures/first-screen.json', import.meta.url), 'utf8')) as FirstScreenFile;
const PRINT = process.env.FIRST_SCREEN_PRINT === '1';   // prints the measured violations to paste into the file (baseline and known)
const CLOCKS: Record<string, string> = { morning: '2026-11-20T05:00:00Z', noon: '2026-11-20T10:30:00Z', evening: '2026-11-20T16:00:00Z' };   // 07:00, 12:30, 18:00 in Athens
const LANGS = ['EL', 'TR', 'EN'] as const;
const MUST_BE_FOUND = ['rei', 'unknown-wait'];   // the Demo has a spray today and an unknown wait: at EVERY clock, width and language these two lines exist; one missing is red, not «no violation»
const SELECTORS: Record<string, string> = { 'first-cut': '[data-testid="cut-today"] > [data-testid="cut"], [data-testid="cut-today"] > .cut-row > [data-testid="cut"]' };

const stable = (page: Page) => page.evaluate(async () => { for (let i = 0, last = -1, n = 0; i < 120 && n < 5; i++) { const h = document.documentElement.scrollHeight; n = h === last ? n + 1 : 0; last = h; await new Promise((ok) => requestAnimationFrame(ok)); } });

/** For each subject: every matching element must end above the top of the tab bar (the page is at its top). Returns the subjects that do not, and those that were found at all. */
async function violations(page: Page, prefix: string): Promise<{ bad: string[]; found: string[]; missing: string[] }> {
  await page.evaluate(() => window.scrollTo(0, 0)); await stable(page);
  const res = await page.evaluate(({ subjects, selectors }) => {
    const bar = document.querySelector('nav.tabs')!.getBoundingClientRect().top;
    return Object.entries(subjects).map(([name, id]) => {
      const sel = selectors[name] ?? `[data-testid="${id}"]`;
      const els = [...document.querySelectorAll(sel)].filter((e) => e.checkVisibility());
      const list = name === 'first-cut' || name === 'first-job' ? els.slice(0, 1) : els;
      return { name, found: list.length > 0, bad: list.some((e) => e.getBoundingClientRect().bottom > bar) };
    });
  }, { subjects: SUBJECTS, selectors: SELECTORS });
  return { bad: res.filter((r) => r.bad).map((r) => `${prefix}.${r.name}`), found: res.filter((r) => r.found).map((r) => r.name), missing: MUST_BE_FOUND.filter((n) => !res.find((r) => r.name === n)?.found).map((n) => `${prefix}.${n}`) };
}

async function season(page: Page, instant: string): Promise<void> {
  await fixClock(page, instant);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'today');
  await expect(page.getByTestId('cut-today')).toBeVisible();
}

for (const [clock, instant] of Object.entries(CLOCKS)) {
  test(`first screen of Σήμερα at ${clock}: every contract subject is above the tab bar, except the known violations`, async ({ page }) => {
    test.setTimeout(120_000);
    await season(page, instant);
    const measured: string[] = []; const missing: string[] = []; const everFound = new Set<string>();
    for (const lang of LANGS) {
      await goTab(page, 'more');
      await page.getByRole('button', { name: lang, exact: true }).click();
      await goTab(page, 'today');
      await expect(page.getByTestId('cut-today')).toBeVisible();
      for (const width of FILE.viewports) {
        await page.setViewportSize({ width, height: 812 });
        const { bad, found, missing: gone } = await violations(page, `${clock}.${width}.${lang.toLowerCase()}`);
        measured.push(...bad); missing.push(...gone); found.forEach((f) => everFound.add(f));
      }
    }
    if (PRINT) console.log(`FIRST_SCREEN ${clock} ${JSON.stringify(measured)}`);
    // the check must not pass because nothing was looked at: the Demo has a spray today (REI), unknown waits, held plantings, orders and jobs at every one of the three clocks
    for (const s of ['rei', 'unknown-wait', 'held-count', 'first-cut', 'order-gap', 'first-job']) expect(everFound.has(s), `${s} was never found on Σήμερα at ${clock}`).toBe(true);
    expect(missing, 'these lines were not on Σήμερα at all (not «no violation»: the check looked at nothing)').toEqual([]);
    const { fresh, fixed } = compare(measured, FILE.known, (k) => k.startsWith(`${clock}.`));
    expect(fresh, 'new first-screen violations: these were inside the first screen before and are not now').toEqual([]);
    expect(fixed, 'these known violations no longer happen: remove them from «known» in tests/fixtures/first-screen.json (the list only shrinks)').toEqual([]);
  });
}

test('escape attempt: 700 px added above the REI line turns the guard red', async ({ page }) => {
  test.setTimeout(60_000);
  await season(page, CLOCKS.noon!);
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
  await page.evaluate(() => { const d = document.createElement('div'); d.style.height = '700px'; document.querySelector('[data-testid="rei-today"]')!.parentElement!.prepend(d); });
  const { bad } = await violations(page, 'noon.375.el');
  const { fresh } = compare(bad, FILE.known, () => true);
  expect(fresh, `the pushed-down REI line must be caught: ${JSON.stringify(bad)}`).toContain('noon.375.el.rei');
});
