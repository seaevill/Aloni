import { expect, test } from '@playwright/test';

// The Demo farm holds the two cases the farmers asked about (fictional, Demo only): parsley with its pace, fertiliser plan and repeating jobs; a field cleared with the shredder («νέα βλάστηση: ημέρα 2»).
test('Demo: parsley has a harvest pace and a fertiliser plan; the cleared field counts new growth; repeating jobs are there', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 });
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();

  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('crop-open').filter({ hasText: 'Μαϊντανός' }).click();
  await expect(page.getByTestId('pace-rate')).toContainText('≈ 3 κλούβες/ημέρα');                    // 54 crates over 18 days (the owner's Demo estimate)
  await expect(page.getByTestId('pace-source')).toHaveText('Πηγή: δική σας εκτίμηση');
  // dv-18: the fertiliser plan is in the planting sheet: open the rows one after the other until the one with the plan (it belongs to ONE planting)
  const rows = page.getByTestId('detail-planting');
  const count = await rows.count();
  for (let i = 0; i < count; i++) {
    await rows.nth(i).click();
    await expect(page.getByTestId('fert-plan')).toBeVisible();
    await page.waitForTimeout(300);                                                                  // the plan is read from the phone after the sheet opens
    if (await page.getByTestId('fert-item').count() > 0) break;
    await page.getByTestId('sheet-close').click();
  }
  const plan = page.getByTestId('fert-plan').filter({ has: page.getByTestId('fert-item') }).first();
  await expect(plan.getByTestId('fert-item')).toHaveCount(2);
  await expect(plan.getByTestId('fert-item').first()).toContainText('όπως το έγραψε ο γεωπόνος');
  await expect(plan).toContainText('κλειστές');
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('crop-detail')).not.toContainText(/ασφαλ/i);

  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('parcel-open').filter({ hasText: 'Κάτω Κάμπος' }).click();
  await expect(page.getByTestId('cut-last')).toContainText('καταστροφέας');
  await expect(page.getByTestId('cut-sprout')).toHaveText('νέα βλάστηση: ημέρα 2');
  await expect(page.getByTestId('water-card')).toBeVisible();
});
