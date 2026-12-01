import { readFileSync } from 'node:fs';
import { expect, test } from '@playwright/test';
import { goTab, openSettings } from './helpers/tabs';

// The built app must work under the real CSP from public/_headers (vite preview does not send it, so we add it).
const csp = /Content-Security-Policy:\s*(.+)/.exec(readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8'))![1].trim();

test('the app runs under the production CSP: no violations, demo import and service worker work', async ({ page, context }) => {
  await context.route('**/*', async (route) => {
    const res = await route.fetch();
    await route.fulfill({ response: res, headers: { ...res.headers(), 'content-security-policy': csp.replace('; upgrade-insecure-requests', '') } });
  });
  const problems: string[] = [];
  page.on('console', (m) => { if (/content security policy|refused to/i.test(m.text())) problems.push(m.text()); });
  await page.addInitScript(() => document.addEventListener('securitypolicyviolation', (e) => console.error(`Refused to: ${e.violatedDirective} ${e.blockedURI}`)));

  await page.goto('/');
  await openSettings(page);
  await page.locator('main button.btn').first().click(); // load the demo farm (IndexedDB)
  await expect(page.getByTestId('demo-banner')).toBeVisible();      // wait until the demo is loaded: its banner pushes the page down, a tap sent before it lands on the wrong spot
  await goTab(page, 'parcels');                                    // dv-6: the field count sits in the header of the Χωράφια list
  await expect(page.getByTestId('kpi-parcels')).toContainText(/Χωράφια\s*5/);
  expect(await page.evaluate(async () => !!(await navigator.serviceWorker.ready).active)).toBe(true);
  expect(problems).toEqual([]);
});

test('the app name and the build date are visible in More (dt-8: no «0.0.0 · local»)', async ({ page }) => {
  await page.goto('/');
  await page.locator('nav.tabs [data-tab="more"]').click();
  await expect(page.locator('main')).toContainText(/Αλώνι · έκδοση \d{1,2}\s[^\s]+\s20\d\d/);
  await expect(page.locator('main')).not.toContainText('0.0.0');
  await expect(page.locator('main')).not.toContainText('local');
});
