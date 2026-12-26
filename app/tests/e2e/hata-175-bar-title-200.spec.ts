import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-175: at 200 % text the scroll bar titles of «Σήμερα», «Φυτά» and «Χωράφια» were squeezed by the chip and the count button: the word broke into 2–9 lines and the button left the screen.
const WIDTHS = [320, 340, 359, 360, 375, 390, 430];
const TABS = ['today', 'crops', 'parcels', 'orders', 'more', 'stock'];

async function check(page: Page, lang: string, sun: boolean): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 });
  await goTab(page, 'today'); await goTab(page, 'more');
  await page.getByRole('button', { name: lang, exact: true }).click();
  for (const tab of TABS) {
    await goTab(page, tab);
    const title = page.locator('.ds-appbar[data-mode="title"] .ds-appbar-title');
    await expect(title).toBeVisible();
    if (tab === 'crops' || tab === 'parcels') await expect(page.getByTestId(`kpi-${tab}`)).toBeVisible();   // the count button is drawn after the database read
    for (const width of WIDTHS) {
      await page.setViewportSize({ width, height: 667 });
      for (const y of [0, 400]) {
        const at = `${sun ? 'sun ' : ''}${lang} ${tab} ${width} px, scroll ${y}`;
        // q-3f: a screen is drawn after its database read. A scroll asked for before that is clamped (the page is only as tall as the phone) and nothing repeats it, so the bar never changed: ask again until the bar has answered.
        await expect(async () => {
          await page.evaluate((top) => window.scrollTo(0, top), y);
          await expect(page.locator('.ds-appbar'), at).toHaveAttribute('data-line', y === 0 ? 'no' : 'yes', { timeout: 1000 });
          if (y > 0) await expect(page.getByTestId('demo-chip'), at).toBeVisible({ timeout: 1000 });
        }).toPass({ timeout: 10_000 });
        // the title size has a transition: poll until it rests
        await expect.poll(() => page.evaluate(() => {
          const bar = document.querySelector<HTMLElement>('.ds-appbar')!;
          const range = document.createRange(); range.selectNodeContents(bar.querySelector('.ds-appbar-title')!);
          const outside = [...bar.children].filter((e) => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.left < -0.5 || r.right > innerWidth + 0.5); }).map((e) => e.className);
          return { titleLines: new Set([...range.getClientRects()].map((r) => Math.round(r.top))).size, outside, barOverflow: Math.max(0, bar.scrollWidth - bar.clientWidth) };
        }), { message: at }).toEqual({ titleLines: 1, outside: [], barOverflow: 0 });
        if (y > 0) await expect(page.getByTestId('demo-chip'), at).toBeVisible();   // the Demo mark is never given up (safety rule 4)
      }
    }
  }
}

for (const sun of [false, true]) {
  for (const lang of ['EL', 'TR', 'EN']) {
    test(`200 % text${sun ? ' in Daylight mode' : ''}, ${lang}: the bar title is one line and nothing leaves the screen`, async ({ page }) => {
      test.setTimeout(120_000);
      await page.setViewportSize({ width: 375, height: 667 });
      await iphone(page);
      await page.addStyleTag({ content: 'html { font-size: 200%; } html[data-sun] { font-size: 225%; }' });
      await openSettings(page); await loadDemoAndSettle(page);
      if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
      await check(page, lang, sun);
    });
  }
}

// Found while measuring: already at normal text size «Χωράφια» broke in two once scrolled on a 320–340 px phone (to 375 px in Daylight mode).
for (const sun of [false, true]) {
  test(`normal text size${sun ? ' in Daylight mode' : ''}: the bar title is one line and nothing leaves the screen`, async ({ page }) => {
    test.setTimeout(120_000);
    await page.setViewportSize({ width: 375, height: 667 });
    await iphone(page);
    await openSettings(page); await loadDemoAndSettle(page);
    if (sun) await page.evaluate(() => { document.documentElement.dataset.sun = ''; });
    await check(page, 'EL', sun);
  });
}
