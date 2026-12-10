import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { pickWorkerLang } from './helpers/worker-lang';
import { workerView } from './helpers/worker-view';
import { openWorkerView } from './helpers/tabs';

test('worker jobs, observations and harvest meet the axe gate in Hindi at 375 px', async ({ page }) => {
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await openWorkerView(page);
  await pickWorkerLang(page, 'हिन्दी');
  await expect(page.getByTestId('hi-review')).toBeVisible();

  const failures: string[] = [];
  for (const tab of ['jobs', 'observe', 'harvest'] as const) {
    await workerView(page, tab);
    const { violations } = await new AxeBuilder({ page }).analyze();
    for (const violation of violations) {
      if (violation.impact === 'critical' || violation.impact === 'serious') {
        failures.push(`${tab}: ${violation.id} (${violation.nodes.map((node) => node.target.join(' ')).join(', ')})`);
      }
    }
  }
  expect(failures).toEqual([]);
});
