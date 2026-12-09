import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings, goTab } from './helpers/tabs';
import { fixClock } from './helpers/clock';
import { pickWorkerLang } from './helpers/worker-lang';
import { loadDemoAndSettle } from './helpers/demo';
import { workerView } from './helpers/worker-view';

// hata-65: the worker's re-entry lines show on EVERY tab (Δουλειές, Συγκομιδή, Σημείωση), in the first screen (812 px), also before the privacy card is acknowledged.
// Display only: the same ReiLines component and keys; no gate changes.
async function worker(page: Page): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page);
  await iphone(page);
  await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await goTab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
}

for (const [lng, name] of [['el', null], ['hi', 'हिन्दी']] as const) {
  test(`${lng}: the Πευκάκια re-entry line is in the first 812 px on every worker tab`, async ({ page }) => {
    await worker(page);
    if (name) await pickWorkerLang(page, name);
    for (const tab of ['jobs', 'harvest', 'observe'] as const) {
      await workerView(page, tab);
      const line = page.getByTestId('worker-rei-line').filter({ hasText: 'Πευκάκια' }).first();
      await expect(line, `${tab}: the line shows`).toBeVisible();
      await expect(line).toHaveAttribute('data-state', 'running');
      const box = (await line.boundingBox())!;
      expect(box.y + box.height, `${tab}: the line is inside the first 812 px (privacy card still open)`).toBeLessThanOrEqual(812);
    }
  });
}
