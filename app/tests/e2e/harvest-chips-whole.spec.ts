import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';
import { iphone } from './helpers/iphone';
import { fixClock } from './helpers/clock';

// q-2f (2026-12-03): the harvest form drew its chips in three steps ~25 ms apart (first only the sowing dates, then the crop names, then the lock and «until» marks) because
// each table is read on its own. A chip drawn without its mark looked free for that moment, and dt-6-icons.spec.ts:15 / harvest-chip-clip.spec.ts counted the locks at the first
// visible chip: «Received: 0» in 20 WebKit CI attempts, never in the final picture. The form now draws the chips once, whole. This test does not time anything: it records every
// picture the page showed (a MutationObserver sees each commit) and asks that no chip is ever shown in a state other than its last one.
test.use({ viewport: { width: 375, height: 812 } });

const OBSERVER = `(() => {
  const log = []; window.__chips = log; let last = '';
  const snap = () => {
    const chips = [...document.querySelectorAll('[data-testid="harvest-chip"]')];
    const state = chips.length + '/' + document.querySelectorAll('[data-testid="harvest-chip"] svg[data-icon="lock"]').length + '/' + chips.map((c) => (c.textContent || '').trim()).join('|');
    if (chips.length && state !== last) { last = state; log.push(state); }
  };
  new MutationObserver(snap).observe(document, { subtree: true, childList: true, attributes: true, characterData: true });
})();`;

async function pictures(page: Page): Promise<string[]> {
  await expect(page.getByTestId('harvest-chip').first()).toBeVisible();
  await page.waitForTimeout(500);   // nothing may change after the first picture; the observer lists every change that did
  return page.evaluate(() => (window as unknown as { __chips: string[] }).__chips);
}

async function demo(page: Page): Promise<void> {
  await page.addInitScript(OBSERVER);
  await fixClock(page, '2026-12-03T10:00:00Z');
  await iphone(page);
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
}

test('the owner harvest form shows its chips once, with their locks (never a chip without its mark first)', async ({ page }) => {
  await demo(page);
  await page.getByTestId('harvest-open').click();
  const seen = await pictures(page);
  expect(seen, 'every different picture of the chips:\n' + seen.join('\n')).toHaveLength(1);
  expect(seen[0]!.split('/')[1], 'the Demo has locked chips').not.toBe('0');
});

test('the worker harvest screen shows its chips once, with their locks', async ({ page }) => {
  await demo(page);
  await goTab(page, 'more');
  await page.getByTestId('open-worker-view').click();
  await page.getByTestId('worker-tab-harvest').click();
  const seen = await pictures(page);
  expect(seen, 'every different picture of the chips:\n' + seen.join('\n')).toHaveLength(1);
  expect(seen[0]!.split('/')[1], 'the Demo has locked chips').not.toBe('0');
});
