import { expect, type Page } from '@playwright/test';

/** dv-22: the worker has no tabs. Home is «jobs»; «harvest» and «observe» are the two forms opened by the two bottom buttons and left with «Επιστροφή». This goes to the wanted one from wherever the page is. */
export async function workerView(page: Page, view: 'jobs' | 'harvest' | 'observe'): Promise<void> {
  const back = page.getByTestId('worker-form-back');
  if (await back.count()) await back.click();
  await expect(page.getByTestId('worker-actions').locator('button')).toHaveCount(2);
  if (view === 'jobs') return;
  await page.getByTestId(`worker-tab-${view}`).click();
  await expect(page.getByTestId('worker-form-back')).toBeVisible();
}
