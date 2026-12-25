import { expect, test, type Page } from '@playwright/test';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// rk-1 (4d-1): «Καλημέρα» as the title of Σήμερα and the drawing's footnote under it (docs/design/hedef-2026-12-14/img/simera.png). Wording approved by Bora on 2026-12-22 (docs/DECISIONS.md).
// The footnote is information only: it switches no rule on. The section heading of the drawing is NOT here: it would push the re-entry card down and break two height budgets (asked in durum.json).
const FOOT = 'Οι κάρτες καιρού εμφανίζονται μόνο με κανόνες εγκεκριμένους από τον γεωπόνο';

async function demoSeason(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.clock.setFixedTime(new Date('2026-11-16T05:30:00Z'));
  await page.goto('/');
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('rei-line').first()).toBeVisible();
}

test('the title of Σήμερα is the greeting without a name; the tab and the document title still say Σήμερα', async ({ page }) => {
  await demoSeason(page);
  await expect(page.locator('main h1')).toHaveText('Καλημέρα');
  await expect(page.locator('nav.tabs [data-tab="today"]')).toContainText('Σήμερα');
  await expect(page).toHaveTitle(/^Σήμερα · /);
});

test('the footnote is the last thing on Σήμερα, in the approved words, and only there', async ({ page }) => {
  await demoSeason(page);
  const foot = page.getByTestId('today-foot');
  await expect(foot).toHaveText(FOOT);
  expect(await page.evaluate(() => document.querySelector('section.today')!.lastElementChild!.getAttribute('data-testid'))).toBe('today-foot');
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await expect(page.getByTestId('today-foot')).toHaveCount(0);
});

test('escape attempt: a fresh phone with no data shows no footnote about weather cards', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByTestId('welcome')).toBeVisible();
  await expect(page.getByTestId('today-foot')).toHaveCount(0);
});

// Large text and Daylight: the longer title and the footnote stay inside the phone, no word cut in two.
for (const zoom of [100, 125, 150, 200]) {
  test(`at ${zoom} % text, 320–430 px, normal and Daylight: greeting and footnote keep their words whole and inside the screen`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await demoSeason(page);
    await page.addStyleTag({ content: `html { font-size:${zoom}% !important } html[data-sun] { font-size:${zoom * 1.125}% !important }` });
    for (const sun of [false, true]) {
      await page.evaluate((s) => { document.documentElement.toggleAttribute('data-sun', s); scrollTo(0, 0); }, sun);
      for (const width of [320, 340, 360, 375, 390, 430]) {
        await page.setViewportSize({ width, height: 667 });
        const bad = await page.evaluate(() => [...document.querySelectorAll('main h1, [data-testid=today-foot]')].flatMap((e) => {
          const out: string[] = [];
          const walk = document.createTreeWalker(e, NodeFilter.SHOW_TEXT);
          for (let n = walk.nextNode() as Text | null; n; n = walk.nextNode() as Text | null) for (const m of n.data.matchAll(/\S+/g)) {
            const r = document.createRange(); r.setStart(n, m.index); r.setEnd(n, m.index + m[0].length);
            const rects = [...r.getClientRects()];
            if (new Set(rects.map((x) => Math.round(x.top))).size > 1) out.push(`split ${m[0]}`);
            if (rects.some((x) => x.right > e.getBoundingClientRect().right + 1 || x.right > innerWidth)) out.push(`outside ${m[0]}`);
          }
          return out;
        }));
        expect.soft(bad, `${width} px${sun ? ' Daylight' : ''}`).toEqual([]);
      }
    }
  });
}
