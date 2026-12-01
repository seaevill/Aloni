import { expect, test } from '@playwright/test';
import { setup } from './helpers/farm';
import { iphone } from './helpers/iphone';

// UX1 step 4 (docs/milestones/UX1-tasks.md): Σήμερα shows the «Εργασίες» hub: one summary line (overdue / today / upcoming / done today) above the groups. Counting only.
test('Σήμερα has the «Εργασίες» heading and a summary line that follows the jobs: a new job moves «σήμερα» from 0 to 1', async ({ page }) => {
  await iphone(page);
  await setup(page, true);
  await expect(page.getByRole('heading', { name: 'Εργασίες' })).toBeVisible();
  const line = page.getByTestId('tasks-counts');
  // dt-8 (32): nothing to count → no line of zeros; the one empty-state sentence stands in its place (and still opens the «Εργασίες» sheet)
  await expect(line).toHaveCount(0);
  await expect(page.getByTestId('jobs-none')).toHaveText('Σήμερα δεν υπάρχουν δουλειές.');
  await expect(page.getByTestId('jobs-none')).not.toContainText('0');
  await page.getByTestId('jobs-none').click();
  await expect(page.getByTestId('recurring')).toBeVisible();
  await page.getByTestId('sheet-close').click();
  await expect(page.getByTestId('sheet-jobs')).toHaveCount(0);
  await page.getByTestId('job-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByTestId('job-dose-same').click();                                            // the owner taps «same as the label»: nothing is filled in by itself
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await page.getByTestId('job-save').click();
  await expect(page.getByTestId('job-saved')).toBeVisible();
  await expect(page.getByTestId('jobs-count-today')).toHaveText('1');                       // dv-9: the group heading counts today's jobs; the row below the cards only counts tomorrow and later (here: none, so it names the sheet)
  await expect(line).toHaveText('Εργασίες');
  await expect(page.getByTestId('jobs-none')).toHaveCount(0);
});
