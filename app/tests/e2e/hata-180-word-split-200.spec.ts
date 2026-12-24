import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-180: at 200 % text (1) the crop page split words in the middle («κλούβ/ες»), (2) a field without a ΚΑΕΚ (Turkish, English) and (3) the register with a cause open (Daylight) slid sideways.
const WIDTHS = [320, 340, 359, 360, 375, 390, 430, 440];

async function large(page: Page, lang: string): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.addInitScript((l) => localStorage.setItem('lang', l), lang);
  await iphone(page);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.addStyleTag({ content: 'html { font-size: 200%; } html[data-sun] { font-size: 225%; }' });
}
const setSun = (page: Page, sun: boolean) => page.evaluate((on) => { if (on) document.documentElement.dataset.sun = ''; }, sun);
const sideways = (page: Page) => page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

async function eachWidth(page: Page, check: (width: number) => Promise<void>): Promise<void> {
  for (const width of WIDTHS) { await page.setViewportSize({ width, height: 667 }); await check(width); }
}

for (const lang of ['el', 'tr', 'en']) for (const sun of [false, true]) {
  const name = `${lang}, 200 % text${sun ? ', Daylight mode' : ''}`;

  test(`${name}: the crop history breaks no word in the middle`, async ({ page }) => {
    await large(page, lang);
    await openSettings(page); await loadDemoAndSettle(page, 'demo-season-load');
    await goTab(page, 'crops');
    await page.locator('main button').filter({ hasText: /Σπανάκι|Ispanak|Spinach/ }).first().click();
    await setSun(page, sun);
    await page.getByTestId('crop-history').evaluate((d) => ((d as HTMLDetailsElement).open = true));
    await expect(page.getByTestId('year-compare')).toBeVisible();
    await eachWidth(page, async (width) => {
      const split = await page.getByTestId('crop-history').evaluate((box) => {
        const out: string[] = [];
        for (const el of box.querySelectorAll('summary, .yearcmp-sums strong')) {
          const node = document.createTreeWalker(el, NodeFilter.SHOW_TEXT).nextNode() as Text;
          for (const m of node.data.matchAll(/\S+/g)) {
            const range = document.createRange();
            range.setStart(node, m.index); range.setEnd(node, m.index + m[0].length);
            if (new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size > 1) out.push(m[0]);
          }
        }
        return out;
      });
      expect.soft(split, `${width}: split words`).toEqual([]);
      expect.soft(await sideways(page), `${width}: sideways`).toBeLessThanOrEqual(0);
    });
  });

  test(`${name}: a field without a ΚΑΕΚ is not wider than the phone`, async ({ page }) => {
    await large(page, lang);
    await goTab(page, 'parcels');
    await page.getByTestId('empty-state').locator('button').first().click();
    const inputs = page.locator('main input.input');
    await inputs.nth(0).fill('Test'); await inputs.nth(1).fill('1');
    await page.getByTestId('parcel-save').click();
    await expect(page.getByTestId('parcel-save')).toBeHidden();
    await page.getByTestId('parcel-open').first().click();
    await expect(page.getByTestId('kaek-none')).toBeAttached();
    await setSun(page, sun);
    await page.evaluate(() => document.querySelectorAll('details').forEach((d) => (d.open = true)));
    await eachWidth(page, async (width) => { expect.soft(await sideways(page), `${width}: sideways`).toBeLessThanOrEqual(0); });
  });

  test(`${name}: the register with a cause open is not wider than the phone`, async ({ page }) => {
    await large(page, lang);
    await openSettings(page); await loadDemoAndSettle(page);
    await goTab(page, 'more'); await page.getByTestId('open-register').click();
    await page.locator('.register-cause-head').first().click();
    await expect(page.getByTestId('register-cause-item').first()).toBeVisible();
    await setSun(page, sun);
    await eachWidth(page, async (width) => { expect.soft(await sideways(page), `${width}: sideways`).toBeLessThanOrEqual(0); });
  });
}
