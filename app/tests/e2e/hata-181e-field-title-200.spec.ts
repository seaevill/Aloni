import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-181e (1): at large text the field name at the top of the field page was wider than its card and was cut off («Παραλιακός Κάμπος», 320–390 px).
const WIDTHS = [320, 340, 360, 375, 390, 430, 440];

async function openFields(page: Page, lang: string, load: 'demo-load' | 'demo-season-load'): Promise<number> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await openSettings(page); await loadDemoAndSettle(page, load);
  await goTab(page, 'parcels');
  await expect(page.getByTestId('parcel-open').first()).toBeVisible();
  return page.getByTestId('parcel-open').count();
}

async function openField(page: Page, i: number) {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.getByTestId('parcel-open').nth(i).click();
  await expect(page.getByTestId('parcel-detail')).toBeVisible();
}

/** Words of the field name drawn on two lines, and words that pass an edge of the card. */
const broken = (page: Page) => page.locator('.parcel-head h1').evaluate((h1) => {
  const card = h1.closest('.card')!.getBoundingClientRect();
  const node = h1.firstChild as Text;
  const out: string[] = [];
  for (const m of node.data.matchAll(/\S+/g)) {
    const range = document.createRange();
    range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
    const rects = [...range.getClientRects()].filter((r) => r.width > 0);
    if (new Set(rects.map((r) => Math.round(r.top))).size > 1) out.push(`split ${m[0]}`);
    if (rects.some((r) => r.right > card.right + 0.5 || r.left < card.left - 0.5)) out.push(`outside ${m[0]}`);
  }
  return out;
});

for (const load of ['demo-load', 'demo-season-load'] as const) for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  test(`${load}, ${lang}, large text${sun ? ', Daylight mode' : ''}: the field name is neither cut off nor split`, async ({ page }) => {
    test.slow();
    const fields = await openFields(page, lang, load);
    await page.addStyleTag({ content: 'html { font-size: var(--zoom); } html[data-sun] { font-size: calc(var(--zoom) * 1.125); }' });
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    expect(fields, 'the Demo has fields, or this test checks nothing').toBeGreaterThan(0);
    for (let i = 0; i < fields; i++) {
      await openField(page, i);
      for (const zoom of ['150%', '200%']) for (const width of WIDTHS) {
        await page.evaluate((z) => document.documentElement.style.setProperty('--zoom', z), zoom);
        await page.setViewportSize({ width, height: 667 });
        expect.soft(await broken(page), `field ${i}, ${zoom}, ${width} px`).toEqual([]);
      }
      await page.getByTestId('detail-back').click();
    }
  });
}

test('a one-word name too long for the card wraps instead of being cut off', async ({ page }) => {
  await openFields(page, 'el', 'demo-load');
  await openField(page, 0);
  await page.locator('.parcel-head h1').evaluate((h1) => { h1.firstChild!.textContent = 'Αγιοκωνσταντινοπουλοκτήματα'; });
  for (const zoom of ['100%', '200%']) for (const width of [320, 440]) {
    await page.evaluate((z) => { document.documentElement.style.fontSize = z; }, zoom);
    await page.setViewportSize({ width, height: 667 });
    expect.soft((await broken(page)).filter((x) => x.startsWith('outside')), `${zoom}, ${width} px`).toEqual([]);
  }
});

test('at normal text size the field name keeps the size of a page title', async ({ page }) => {
  const fields = await openFields(page, 'el', 'demo-season-load');
  for (let i = 0; i < fields; i++) {
    await openField(page, i);
    for (const zoom of ['100%', '112.5%']) for (const width of [320, 375]) {
      await page.evaluate((z) => { document.documentElement.style.fontSize = z; }, zoom);
      await page.setViewportSize({ width, height: 667 });
      const [own, title] = await page.locator('.parcel-head h1').evaluate((h1) => {
        const probe = document.createElement('h1');
        h1.closest('.parcel-page')!.append(probe);
        const size = getComputedStyle(probe).fontSize;
        probe.remove();
        return [getComputedStyle(h1).fontSize, size];
      });
      expect(own, `field ${i}, ${zoom}, ${width} px`).toBe(title);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
    await page.getByTestId('detail-back').click();
  }
});
