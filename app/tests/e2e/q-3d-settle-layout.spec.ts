import { expect, test } from '@playwright/test';
import { settleLayout } from './helpers/settle';

// q-3d: the wait itself. A screen drawn in stages can pause longer than 20 frames (gaps of 295-347 ms were seen) and then move again; and a thing that never stops must say so, not run into the test's own timeout.
test.describe.configure({ retries: 0 });

const row = '<div data-testid="row" style="position:relative;top:0">row</div>';

test('a pause of 420 ms between two moves is not «settled»', async ({ page }) => {
  await page.setContent(row);
  await page.evaluate(() => { setTimeout(() => { (document.querySelector('[data-testid="row"]') as HTMLElement).style.top = '66px'; }, 420); });
  await settleLayout(page, 'row');
  expect(await page.getByTestId('row').evaluate((el) => (el as HTMLElement).style.top)).toBe('66px');
});

test('a row that never stops fails with «did not settle», naming it', async ({ page }) => {
  await page.setContent(row);
  await page.evaluate(() => { let y = 0; setInterval(() => { y = (y + 7) % 70; (document.querySelector('[data-testid="row"]') as HTMLElement).style.top = `${y}px`; }, 30); });
  await expect(settleLayout(page, 'row', 20, 1500)).rejects.toThrow(/data-testid="row".*did not settle within 1500 ms/);
});

test('a row that is redrawn as a new element is followed, not read from the removed one', async ({ page }) => {
  await page.setContent(`<div id="box">${row}</div>`);
  await page.evaluate(() => { setTimeout(() => { document.getElementById('box')!.innerHTML = '<div data-testid="row" style="position:relative;top:50px">new</div>'; }, 100); });
  await settleLayout(page, 'row');
  await expect(page.getByTestId('row')).toHaveText('new');
});
