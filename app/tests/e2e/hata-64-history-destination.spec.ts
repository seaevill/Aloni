import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { loadDemoAndSettle } from './helpers/demo';
import { settleLayout } from './helpers/settle';

// hata-64: a harvest recorded with «Αποθήκη» showed «άγνωστο – παλιά καταγραφή» in Ιστορικό, because the answer lives on this phone until the server column is on and Ιστορικό read only the row.
test.use({ viewport: { width: 375, height: 812 } });

test('a harvest saved with «Αποθήκη» (season Demo) shows «Αποθήκη» in Ιστορικό, not «άγνωστο»', async ({ page }) => {
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.getByTestId('harvest-open').click();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByTestId('harvest-crates').fill('12');
  await page.getByTestId('harvest-cutby-option').first().click();
  await page.getByTestId('harvest-dest-store').click();
  await page.getByTestId('harvest-save').click();
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
  await expect(page.getByTestId('what-happened')).toContainText('Στην αποθήκη μπήκαν 12 κλούβες');   // hata-109: Σήμερα is drawn again after the save and grows in stages (the sentences about the day, the loads line)...
  await expect(page.getByTestId('loads-line')).toBeVisible();
  await settleLayout(page, 'history-open');                                                         // ...so the row is tapped only once it has stopped moving (a tap straddling a move is lost)
  await page.getByTestId('history-open').click();
  const card = page.getByTestId('harvest-breakdown-open').filter({ hasText: 'Σπανάκι' }).first();
  await card.click();
  await expect(page.getByTestId('harvest-breakdown-count')).toContainText('12');
  await expect(page.getByTestId('harvest-destination')).toHaveText('Αποθήκη');
});
