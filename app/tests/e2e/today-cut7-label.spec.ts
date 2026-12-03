import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { loadDemoAndSettle } from './helpers/demo';

// hata-22: the Σήμερα tile «Κλούβες 7 ημ.» shows the SUM of seven days (77 = 46+12+19 in the weekly report) but its caption said «ανά ημέρα», which reads as 77 crates per day.
for (const [lang, perDay] of [['el', /ανά ημέρα/], ['en', /per day/i], ['tr', /günlük/i]] as const) {
  test(`season Demo (${lang}): the 7-day crates tile does not call its total «per day»`, async ({ page }) => {
    await page.setViewportSize({ width: 375, height: 812 });
    await page.addInitScript((l) => { try { localStorage.setItem('lang', l); } catch { /* ignore */ } }, lang);
    await iphone(page);
    await openSettings(page);
    await loadDemoAndSettle(page, 'demo-season-load');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await page.locator('nav.tabs [data-tab="orders"]').click();
    const tile = page.getByTestId('today-cut7-big');
    await expect(tile.locator('.ds-bignum-value')).toHaveText(/\d/);
    expect(Number((await tile.locator('.ds-bignum-value').innerText()).replace(/\D/g, '')), 'the tile shows a 7-day total').toBeGreaterThan(0);
    await expect(tile.locator('figcaption')).not.toHaveText(perDay);
    await expect(tile.locator('figcaption')).not.toBeEmpty();
  });
}
