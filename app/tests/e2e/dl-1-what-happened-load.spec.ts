import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';

// dl-1 (3/10), CI WebKit: the block was drawn from the rows that had loaded SO FAR. The harvests load on their own, so for a moment it said «Σήμερα δεν έχει γραφτεί καμία κοπή» without the
// last-cut line (and could say «no cut» while the harvests were still on their way). It must appear once, complete, only after every table it reads has loaded.
test('the block is never drawn from half-loaded data (slow phone): every version of it that ever appears has the same sentences', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-season-load').click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.addInitScript(() => {
    const seen: string[] = []; (window as unknown as { __wh: string[] }).__wh = seen;
    new MutationObserver(() => { const b = document.querySelector('[data-testid="what-happened"]'); const t = b ? (b as HTMLElement).innerText : ''; if (t !== '' && seen[seen.length - 1] !== t) seen.push(t); }).observe(document, { subtree: true, childList: true, characterData: true });
  });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 12 });
  await page.reload();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await expect(page.getByTestId('what-happened')).toBeVisible({ timeout: 30_000 });
  await expect(page.getByTestId('today-who-more')).toBeVisible();
  await page.waitForTimeout(1500);
  const seen = await page.evaluate(() => (window as unknown as { __wh: string[] }).__wh);
  expect(seen, 'the block appeared in more than one version').toHaveLength(1);
  expect(seen[0]).toContain('Η τελευταία κοπή');
});
