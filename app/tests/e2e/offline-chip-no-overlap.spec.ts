import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-57 (QA F8): offline, the chip sat over the title of Σήμερα («Σήμερ») and, scrolled, over the content. It has its own place now: it never overlaps the title or any text.
type Box = { x: number; y: number; w: number; h: number };
async function overlaps(page: Page): Promise<string[]> {
  return page.evaluate(() => {
    const chip = document.querySelector('[data-testid="sync-chip"]');
    if (!chip) return ['no chip'];
    const c = chip.getBoundingClientRect();
    const bad: string[] = [];
    const walker = document.createTreeWalker(document.querySelector('main')!, NodeFilter.SHOW_TEXT);
    for (let n = walker.nextNode(); n; n = walker.nextNode()) {
      const el = n.parentElement!;
      if (chip.contains(el) || !n.textContent?.trim()) continue;
      const r = document.createRange(); r.selectNodeContents(n);
      for (const b of Array.from(r.getClientRects())) {
        if (b.width < 1 || b.height < 1) continue;
        if (b.left < c.right && b.right > c.left && b.top < c.bottom && b.bottom > c.top) bad.push(`${n.textContent!.trim().slice(0, 30)} @${Math.round(b.top)}`);
      }
    }
    return bad;
  });
}
for (const width of [320, 375, 390, 430]) {
  for (const lang of ['el', 'tr', 'en']) {
    test(`offline chip overlaps nothing on Σήμερα at ${width} px, ${lang}`, async ({ page, context }) => {
      await page.setViewportSize({ width, height: 812 });
      await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch { /* none */ } }, lang);
      await iphone(page);
      await openSettings(page);
      await loadDemoAndSettle(page, 'demo-season-load');
      await page.locator('nav.tabs [data-tab="today"]').click();
      await expect(page.getByTestId('today-counts')).toBeVisible();
      await context.setOffline(true);
      await expect(page.getByTestId('sync-chip')).toBeVisible();
      const h1 = page.locator('main h1').first();
      const chip = (await page.getByTestId('sync-chip').boundingBox()) as Box | null;
      const title = (await h1.boundingBox()) as Box | null;
      expect(chip && title).toBeTruthy();
      const hit = !!chip && !!title && chip.x < title.x + title.w && chip.x + chip.w > title.x && chip.y < title.y + title.h && chip.y + chip.h > title.y;
      expect(hit, 'chip box vs h1 box').toBe(false);
      expect(await overlaps(page), 'top').toEqual([]);
      for (const y of [300, 700, 1400]) {
        await page.evaluate((v) => window.scrollTo(0, v), y);
        expect(await overlaps(page), `scrolled ${y}`).toEqual([]);
      }
      await context.setOffline(false);
    });
  }
}
