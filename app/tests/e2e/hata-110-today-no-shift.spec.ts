import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';

// hata-110: after the owner saves a harvest, Σήμερα grew in stages for about half a second (the sentences about the day, then the loads line), pushing «history-open» down by 4 px and then by 66 px.
// A tap in that window landed on the wrong row or was lost. The page must keep every row where it is, frame by frame, from the moment «harvest-saved» is visible until one second later.
// hata-64-history-destination still waits for the stages (settleLayout): that wait stays; this test proves the farmer no longer needs it.
test.use({ viewport: { width: 375, height: 812 } });

test('after a harvest is saved, no row of Σήμερα moves for one second (requestAnimationFrame, 1 px)', async ({ page }) => {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('harvest-open').click();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByTestId('harvest-crates').fill('12');
  await page.getByTestId('harvest-cutby-option').first().click();
  await page.getByTestId('harvest-dest-store').click();

  // the recorder is armed BEFORE the save: it starts its clock on the frame where «harvest-saved» first exists, so no stage is missed
  await page.evaluate(() => {
    const w = window as unknown as { __shift: Promise<Record<string, number[]>> };
    w.__shift = new Promise((done) => {
      const top = (el: Element | null): number | null => (el ? Math.round((el.getBoundingClientRect().top + window.scrollY) * 100) / 100 : null);
      const out: Record<string, number[]> = { 'history-open': [], 'below-notice': [] };
      let t0 = -1;
      const tick = (now: number): void => {
        const saved = document.querySelector('[data-testid="harvest-saved"]');
        if (saved && t0 < 0) t0 = now;
        if (t0 >= 0) {
          const notice = document.querySelector('[data-testid="harvest-saved-where"]') ?? saved;
          for (const [k, v] of [['history-open', top(document.querySelector('[data-testid="history-open"]'))], ['below-notice', top(notice?.nextElementSibling ?? null)]] as const) if (v !== null) out[k]?.push(v);
          if (now - t0 >= 1000) { done(out); return; }
        }
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
  });
  await page.getByTestId('harvest-save').click();
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
  const tops = await page.evaluate(() => (window as unknown as { __shift: Promise<Record<string, number[]>> }).__shift);

  for (const [name, list] of Object.entries(tops)) {
    expect(list.length, `${name}: frames measured`).toBeGreaterThan(30);
    const spread = Math.max(...list) - Math.min(...list);
    expect(spread, `${name} moved by ${spread} px (tops: ${[...new Set(list)].join(' → ')})`).toBeLessThanOrEqual(1);
  }
  // the information is all still there once the page has settled (nothing was hidden to keep it still)
  await expect(page.getByTestId('what-happened')).toContainText('Στην αποθήκη μπήκαν 12 κλούβες');
  await expect(page.getByTestId('loads-line')).toBeVisible();
});
