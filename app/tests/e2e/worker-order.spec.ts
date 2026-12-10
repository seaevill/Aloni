import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openWorkerView } from './helpers/tabs';

// ev-26: a free job says what / where first; the page runs my jobs -> open jobs -> notes; one language row; the tray label «Συγκομιδή» is one line.
for (const width of [320, 375]) {
  test(`worker jobs page at ${width} px: order, free-job line, one language row, one-line tray`, async ({ page }) => {
    await page.setViewportSize({ width, height: 812 });
    await iphone(page);
    await page.getByTestId('empty-state').locator('button').nth(1).click();
    await expect(page.getByTestId('today-counts')).toBeVisible();
    await page.locator('nav.tabs [data-tab="more"]').click();
    await openWorkerView(page);
    await expect(page.getByTestId('worker-app')).toBeVisible();

    // the four languages are folded behind ONE row
    await expect(page.getByTestId('worker-lang').locator('.seg button')).toHaveCount(0);
    await page.getByTestId('worker-lang-toggle').click();
    await expect(page.getByTestId('worker-lang').locator('.seg button')).toHaveCount(4);
    for (const b of await page.getByTestId('worker-lang').locator('.seg button').all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(72);
    await page.getByTestId('worker-lang-toggle').click();

    // free job: «Ψεκασμός · …» comes BEFORE the product name
    const free = page.getByTestId('worker-free-job').first();
    await expect(free).toBeVisible();
    const what = free.getByTestId('worker-free-what');
    await expect(what).toContainText('Ψεκασμός');
    const w = (await what.boundingBox())!; const title = (await free.locator('.job-title').boundingBox())!;
    expect(w.y, 'what/where line is above the product').toBeLessThan(title.y);

    // order: my jobs, then open jobs, then notes
    const mine = (await page.getByTestId('worker-job').first().boundingBox())!;
    const board = (await page.getByTestId('worker-board').boundingBox())!;
    const notes = (await page.getByTestId('note-text').boundingBox())!;
    expect(mine.y, 'my jobs above open jobs').toBeLessThan(board.y);
    expect(board.y, 'open jobs above notes').toBeLessThan(notes.y);

    // the tray label is one line (no hyphen break) and nothing hides behind the tray's end
    const label = page.getByTestId('worker-tab-harvest').locator('span').last();
    const box = (await label.boundingBox())!;
    expect(box.height, 'one line').toBeLessThan(30);
    expect(await label.evaluate((el) => el.scrollWidth <= el.clientWidth + 1)).toBe(true);
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    const exit = (await page.getByTestId('worker-exit').boundingBox())!; const tray = (await page.getByTestId('worker-actions').boundingBox())!;
    expect(exit.y + exit.height, 'exit button ends above the tray').toBeLessThanOrEqual(tray.y + 1);
  });
}
