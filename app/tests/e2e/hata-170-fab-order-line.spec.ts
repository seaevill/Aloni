import { expect, test } from '@playwright/test';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { openOrders, openSettings } from './helpers/tabs';
import { TEST_NOW } from '../helpers/clock';

// hata-170: with the «not shown above» sentence under it (an order for a product with no crop) the order line of «Σήμερα» kept no column free, so the visible «＋» sat on its text.
const file = { name: 'klouves-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data: {
  'klv.db.cfg': { products: [{ id: 'p1', name: 'Άνηθος' }, { id: 'p2', name: 'Κάτι άγνωστο' }], clients: [] },
  'klv.db.day.2026-11-21': { orders: { c1: { p1: 2, p2: 3 } } },
} })) };

for (const width of [320, 360, 375, 390, 430]) {
  test(`the visible plus never covers the order line that has the «not shown» sentence (${width} px)`, async ({ page }) => {
    await fixClock(page);
    await page.setViewportSize({ width, height: 667 });
    await page.goto('/');
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await openOrders(page, 'klouves');
    await page.getByTestId('orders-file').setInputFiles(file);
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('loads-unmapped')).toBeVisible();
    const state = () => page.evaluate(() => {
      const fab = document.querySelector('[data-testid=quick-open]')!;
      const settled = fab.getAttribute('data-fab-for') === scrollY + ':' + document.documentElement.scrollHeight;
      const f = fab.getBoundingClientRect(); const hit: string[] = [];
      const w = document.createTreeWalker(document.querySelector('[data-testid=loads-line]')!, NodeFilter.SHOW_TEXT);
      for (let n = w.nextNode(); n; n = w.nextNode()) {
        if (!n.textContent?.trim()) continue;
        const rg = document.createRange(); rg.selectNodeContents(n);
        for (const r of Array.from(rg.getClientRects())) if (r.width > 0 && r.left < f.right && f.left < r.right && r.top < f.bottom && f.top < r.bottom) hit.push(n.textContent.trim());
      }
      return { settled, hit, at: Math.round(scrollY), max: document.documentElement.scrollHeight - innerHeight };
    });
    for (let y = 0; ; y += 24) {
      await page.evaluate((v) => new Promise<void>((done) => { window.scrollTo(0, v); requestAnimationFrame(() => requestAnimationFrame(() => done())); }), y);
      let s = await state();
      await expect.poll(async () => { s = await state(); return s.settled; }, `scroll ${y}: the plus is placed for the page as it is now`).toBe(true);
      expect(s.hit, `scroll ${s.at}: the plus covers`).toEqual([]);
      if (y >= s.max) break;
    }
  });
}
