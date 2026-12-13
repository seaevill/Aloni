import { mkdirSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { goTab, openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// rk-2b: the customers view of Παραγγελίες and the order form, measured and photographed at 320/375/390/430 (RK2_SHOTS=<dir>, RK2_PHASE=before|after). The crop names must not be cut or overflow in the three columns, 320 px included.
const SHOTS = process.env.RK2_SHOTS; const PHASE = process.env.RK2_PHASE ?? 'after';
const tid = (page: Page, id: string) => page.getByTestId(id);
/** The layout has stopped moving: the page height is the same on four reads in a row. */
async function settle(page: Page): Promise<void> {
  let last = -1; let still = 0;
  await expect.poll(async () => { const h = await page.evaluate(() => document.documentElement.scrollHeight); still = h === last ? still + 1 : 0; last = h; return still; }, { intervals: [150] }).toBeGreaterThanOrEqual(4);
}

test.describe('rk-2b customers and order form', () => {
  for (const w of [320, 375, 390, 430]) {
    test(`width ${w}: crop names fit, the form is on one screen`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 812 });
      await fixClock(page, '2026-11-20T10:30:00Z'); await iphone(page); await openSettings(page);
      await loadDemoAndSettle(page, 'demo-season-load'); await goTab(page, 'today'); await expect(tid(page, 'cut-today')).toBeVisible();
      await page.locator('nav.tabs [data-tab="orders"]').click(); await tid(page, 'open-customers').click();
      await expect(tid(page, 'customer').first()).toBeVisible(); await settle(page);
      if (SHOTS) { mkdirSync(SHOTS, { recursive: true }); await page.screenshot({ path: `${SHOTS}/rk-2b-customers-${w}-${PHASE}.png`, fullPage: true }); }
      const newOrder = await tid(page, 'order-new').count();
      if (newOrder) { await tid(page, "order-new").click(); await tid(page, "order-new-customer").filter({ hasText: 'Πελάτης Α' }).click(); } else await tid(page, 'customer').filter({ hasText: 'Πελάτης Α' }).click();
      await expect(tid(page, 'order-crop-spinach')).toBeVisible(); await settle(page);
      await tid(page, 'order-crop-spinach').click(); await tid(page, 'order-crates').fill('3');
      if (SHOTS) await page.screenshot({ path: `${SHOTS}/rk-2b-orderform-${w}-${PHASE}.png`, fullPage: true });
      const m = await page.evaluate(() => {
        const btns = [...document.querySelectorAll<HTMLElement>('[data-testid^="order-crop-"]')];
        const bar = document.querySelector('nav.tabs')?.getBoundingClientRect().top ?? innerHeight;
        const save = document.querySelector<HTMLElement>('[data-testid="order-save"]')!.getBoundingClientRect();
        return { broken: btns.filter((b) => { const txt = b.textContent ?? ''; if (/\s/.test(txt.trim())) return false; const r = document.createRange(); r.selectNodeContents(b); return r.getClientRects().length > 1; }).map((b) => `${b.textContent} w${b.clientWidth} pad${getComputedStyle(b).paddingLeft} fs${getComputedStyle(b).fontSize} ow${getComputedStyle(b).overflowWrap}`), cut: btns.filter((b) => b.scrollWidth > b.clientWidth + 1).map((b) => b.textContent), lines: Math.max(...btns.map((b) => Math.round(b.getBoundingClientRect().height))), saveBottom: Math.round(save.bottom + scrollY), bar: Math.round(bar), docW: document.documentElement.scrollWidth };
      });
      console.log(`RK2B ${w} ${JSON.stringify(m)}`);
      expect(m.cut, 'no crop name is cut').toEqual([]);
      expect(m.broken, 'no one-word crop name is broken inside the word').toEqual([]);
      expect(m.docW, 'no horizontal overflow').toBeLessThanOrEqual(w);
      if (newOrder) expect(m.saveBottom, 'the save button is inside the first screen').toBeLessThanOrEqual(m.bar);
    });
  }

  test('«Νέα παραγγελία» is on the main view; no customer chosen means no form and no order; a chosen one writes the order and it shows on the customer', async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await fixClock(page, '2026-11-20T10:30:00Z'); await iphone(page); await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load'); await goTab(page, 'today');
    await page.locator('nav.tabs [data-tab="orders"]').click();
    await tid(page, 'orders-new').click();                                        // from the main view: the plus is the way in
    await expect(tid(page, 'order-new-form')).toBeVisible();
    await expect(tid(page, 'order-save'), 'no customer chosen: no form, nothing to save').toHaveCount(0);
    await tid(page, 'order-new-customer').filter({ hasText: 'Πελάτης Ε' }).click();
    await expect(tid(page, 'order-new-customer')).toHaveCount(1);                 // the chips fold to the chosen one
    await tid(page, 'order-crop-spinach').click(); await tid(page, 'order-crates').fill('3');
    await tid(page, 'order-save').click();
    await expect(tid(page, 'order-saved')).toBeVisible();
    await tid(page, 'order-new-back').click(); await expect(tid(page, 'customer').first()).toBeVisible();
    await tid(page, 'customer').filter({ hasText: 'Πελάτης Ε' }).click();
    await expect(tid(page, 'customer-order').filter({ hasText: 'Σπανάκι' }).first()).toContainText('Σπανάκι · 3 κλούβες');
  });
});
