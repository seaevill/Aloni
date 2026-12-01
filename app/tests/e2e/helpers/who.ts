import { expect, type Page } from '@playwright/test';

/** dl-1 (3/10): the jobs done and the records made today sit behind one «Αναλυτικά (N)» row under the sentences of «Τι έγινε σήμερα»; open it (once) to reach the rows. */
export async function openWho(page: Page): Promise<void> {
  const more = page.getByTestId('today-who-more');
  await expect(more).toBeVisible();
  if ((await more.getAttribute('open')) === null) await more.locator('summary').click();
  await expect(more).toHaveAttribute('open', '');
}
