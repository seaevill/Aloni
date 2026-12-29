import { expect, test, type Page } from '@playwright/test';
import { loadDemoAndSettle } from './helpers/demo';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';

// hata-183: scroll anchoring was off on the screens with a title bar (hata-179), so a line appearing above a scrolled list («saved», an error) pushed every button down under the finger.
// Anchoring is on again; to keep hata-179 away, the room the bar gives up when its title shrinks stays in the page.

// WebKit keeps the old behaviour (anchoring off, nothing measured: see AppBar.tsx), so this spec runs in the «chromium» project of playwright.config.ts, in CI too.

async function openToday(page: Page, percent: number): Promise<void> {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await iphone(page);
  await page.addStyleTag({ content: `html { font-size: ${percent}%; }` });
  await openSettings(page); await loadDemoAndSettle(page);
  await goTab(page, 'today');
  await expect(page.locator('.ds-appbar[data-mode="title"] .ds-appbar-title')).toBeVisible();
}

const frames = (page: Page) => page.evaluate(() => new Promise<void>((done) => { let n = 8; const f = () => (n-- <= 0 ? done() : requestAnimationFrame(f)); f(); }));

for (const percent of [100, 200]) {
  test(`${percent} % text: scrolling does not move the content under the title bar in the page`, async ({ page }) => {
    test.setTimeout(120_000);
    await openToday(page, percent);
    const at = () => page.evaluate(() => document.querySelector('.today .ds-appbar-sub')!.getBoundingClientRect().top + window.scrollY);
    const top = await at();
    for (const y of [16, 300, 0]) {
      await page.evaluate((to) => window.scrollTo(0, to), y); await frames(page);
      expect(Math.abs((await at()) - top), `scrolled to ${y}`).toBeLessThan(1);
    }
  });

  test(`${percent} % text: a line appearing above a scrolled «Σήμερα» leaves the button under the finger where it was`, async ({ page }) => {
    test.setTimeout(120_000);
    await openToday(page, percent);
    // scroll until a button of the list sits in the middle of the screen
    const found = await page.evaluate(() => {
      const button = [...document.querySelectorAll<HTMLElement>('.today button')].find((b) => b.getBoundingClientRect().top + window.scrollY > 600 && b.offsetHeight > 0);
      if (!button) return false;
      window.scrollTo(0, button.getBoundingClientRect().top + window.scrollY - 330);
      button.dataset.finger = '';
      return true;
    });
    expect(found).toBe(true);
    await frames(page);
    const button = page.locator('[data-finger]');
    const before = (await button.boundingBox())!.y;
    await page.evaluate(() => {   // where the «saved» confirmations of this screen appear, as tall as one of them
      const line = document.createElement('div');
      line.style.height = '54px';
      document.querySelector('.today .ds-appbar-sub')!.after(line);
    });
    await frames(page);
    expect(Math.abs((await button.boundingBox())!.y - before)).toBeLessThan(1);
  });
}

test('200 % text without the Demo strip: an empty strip does not swallow the bar\'s margin', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 480 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await iphone(page);
  await page.addStyleTag({ content: 'html { font-size: 200%; }' });
  await openSettings(page);
  await goTab(page, 'more');
  await expect(page.locator('.ds-appbar[data-mode="title"] .ds-appbar-title')).toBeVisible();
  const at = () => page.evaluate(() => document.querySelector('.ds-appbar-strip ~ :not(:empty)')!.getBoundingClientRect().top + window.scrollY);
  const top = await at();
  await page.evaluate(() => window.scrollTo(0, 40)); await frames(page);
  await expect(page.locator('.ds-appbar')).toHaveAttribute('data-line', 'yes');
  expect(Math.abs((await at()) - top)).toBeLessThan(1);
});

// bekçi, round 2: measuring must not write data-line (hata-179 counts those writes as flicker, and CI's Chromium runs it).
test('measuring the bar at the top never writes data-line', async ({ page }) => {
  await openToday(page, 200);
  await page.evaluate(() => {
    const bar = document.querySelector<HTMLElement>('.ds-appbar')!;
    const seen = window as unknown as { writes: number };
    seen.writes = 0;
    new MutationObserver((list) => { seen.writes += list.length; }).observe(bar, { attributes: true, attributeFilter: ['data-line'] });
  });
  await page.setViewportSize({ width: 320, height: 667 });
  await expect(page.locator('.ds-appbar')).toHaveAttribute('data-measured', '320');
  await frames(page);
  expect(await page.evaluate(() => (window as unknown as { writes: number }).writes)).toBe(0);
});
