import { expect, test, type Page } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { goTab, openSettings } from './helpers/tabs';

// hata-181h (6), Παραγγελίες at large text: «Μαϊντανός» was wider than the name column of the four-week table (3,3 px at 340 px, 112,5 %). The gap between the columns now gives way, down to 4 px, only in el and hi.
const WIDTHS = [320, 340, 341, 345, 349, 350, 359, 375, 385, 390, 412, 430, 440];
const SIZES = [100, 112.5, 125, 137.5, 150, 175, 200];
const NAMES = ['Μαϊντανός', 'Κόλιανδρο', 'Παντζάρια'];   // the second and third are not in the Demo's table: written over its first name

async function open(page: Page, lang: string): Promise<void> {
  await fixClock(page);
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await page.goto('/');
  await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
  await goTab(page, 'orders');
  await expect(page.getByTestId('fourweeks-row').first()).toBeVisible();
}
const resize = async (page: Page, width: number, size: number, sun: boolean): Promise<void> => {
  await page.setViewportSize({ width, height: 800 });
  await page.evaluate(([s, sn]) => { document.documentElement.toggleAttribute('data-sun', sn as boolean); document.documentElement.style.fontSize = `${(s as number) * (sn ? 1.125 : 1)}%`; }, [size, sun] as const);
};
const measure = (page: Page, names: string[]) => page.getByTestId('fourweeks').evaluate((box, list) => {
  const row = box.querySelector('.fw-grid > .fw-row:nth-child(2)')!;
  const head = row.querySelector('[role="rowheader"]')!;
  const stacked = getComputedStyle(box.querySelector('.fw-grid > .fw-row')!).position === 'absolute';
  const gap = parseFloat(getComputedStyle(row).columnGap);
  const keep = head.textContent;
  const spills: string[] = [];
  for (const name of [keep!, ...list]) {
    head.textContent = name;
    const own = head.getBoundingClientRect();
    const range = document.createRange(); range.selectNodeContents(head);
    const over = Math.max(...[...range.getClientRects()].map((r) => r.right - own.right));
    if (over > 0.5) spills.push(`${name} +${over.toFixed(1)}`);
  }
  // every parsley row of the table as it stands
  for (const h of box.querySelectorAll('[role="rowheader"]')) {
    if (!h.textContent!.includes('Μαϊντανός')) continue;
    const range = document.createRange(); range.selectNodeContents(h);
    const over = Math.max(...[...range.getClientRects()].map((r) => r.right - h.getBoundingClientRect().right));
    if (over > 0.5) spills.push(`row ${h.textContent} +${over.toFixed(1)}`);
  }
  head.textContent = keep;
  return { stacked, gap, spills };
}, names);

for (const lang of ['el', 'hi']) {
  test(`${lang}: the crop names of the four-week table stay in their column at large text`, async ({ page }) => {
    test.setTimeout(120_000);
    await open(page, lang);
    const names = lang === 'hi' ? NAMES.map((n) => `· ${n}`) : NAMES;
    for (const sun of [false, true]) for (const size of SIZES) for (const width of WIDTHS) {
      await resize(page, width, size, sun);
      const where = `${lang}${sun ? ', Daylight' : ''}, ${size} %, ${width} px`;
      const m = await measure(page, names);
      if (m.stacked) continue;
      expect.soft(m.spills, where).toEqual([]);
      expect.soft(m.gap, `${where}: gap`).toBeGreaterThanOrEqual(4);
      expect.soft(m.gap, `${where}: gap`).toBeLessThanOrEqual(8);
    }
    // where the names fitted before, the table is what it was: the full 8 px gap
    for (const [width, size] of [[320, 100], [375, 100], [350, 112.5], [375, 112.5], [440, 125]] as const) {
      await resize(page, width, size, false);
      expect((await measure(page, [])).gap, `${lang}, ${size} %, ${width} px`).toBe(8);
    }
  });
}

test('tr and en keep the 8 px gap everywhere', async ({ page }) => {
  await open(page, 'en');
  for (const lang of ['en', 'tr']) {
    await page.evaluate((l) => { document.documentElement.lang = l; }, lang);
    for (const sun of [false, true]) for (const [width, size] of [[340, 112.5], [375, 125], [412, 137.5]] as const) {
      await resize(page, width, size, sun);
      const m = await measure(page, []);
      if (!m.stacked) expect.soft(m.gap, `${lang}, ${size} %, ${width} px`).toBe(8);
    }
  }
});
