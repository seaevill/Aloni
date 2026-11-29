import type { Page } from '@playwright/test';

/** The worker's language choice is one folded row: open it, then press the language (it folds again by itself). */
export async function pickWorkerLang(page: Page, name: string | RegExp): Promise<void> {
  const box = page.getByTestId('worker-lang');
  if ((await box.locator('.seg button').count()) === 0) await page.getByTestId('worker-lang-toggle').click();
  await box.getByRole('button', { name }).click();
}
