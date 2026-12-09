import { expect, test, type Page } from '@playwright/test';

// dv-23 (1/2): the sheet shell at 320 and 375 px. Handle, focusable body, overscroll contained, focus in on open and back on close, a sticky action bar that never hides the last field, axe.
// (1) the design-system gallery's long form sheet (a fixed fixture, so the geometry is the same on every run); (2) a real sheet with a real form: Εργασίες + the repeating-job form.
const rect = (loc: ReturnType<Page['locator']>) => loc.evaluate((e) => { const r = e.getBoundingClientRect(); return { top: r.top, bottom: r.bottom, left: r.left, right: r.right }; });
async function axeSerious(page: Page): Promise<string[]> {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));   // the slide-up is over (the settle helper waits for 0 animations; a loading one in the Demo keeps it from ever being 0)
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const axe = await new AxeBuilder({ page }).analyze();
  return axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id);
}
async function lastFieldReachable(page: Page, field: ReturnType<Page['locator']>, w: number): Promise<void> {
  const bar = page.locator('.ds-sheet .ds-sheet-actions');
  await page.locator('.ds-sheet-body').evaluate((e) => { e.scrollTop = e.scrollHeight; });
  await expect.poll(async () => (await rect(field)).bottom <= (await rect(bar)).top + 1).toBe(true);        // the last field is not under the bar
  expect(await field.evaluate((e) => { const r = e.getBoundingClientRect(); return document.elementFromPoint((r.left + r.right) / 2, (r.top + r.bottom) / 2) === e; })).toBe(true);   // and a tap lands on it
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(w);
}

for (const [w, h] of [[320, 568], [375, 667]] as const) {
  test(`gallery form sheet at ${w} px: shell, sticky bar at the bottom edge, last field reachable, axe`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: 'reduce' });   // q-2w: axe must not sample a fade
    await page.goto('/?ds-gallery');
    await page.getByTestId('sheet-form-open').click();
    const sheet = page.locator('.ds-sheet');
    const body = sheet.locator('.ds-sheet-body');
    await expect(sheet).toBeVisible();
    await expect(sheet.locator('h2')).toBeFocused();                                   // focus goes into the sheet on open
    await expect(sheet.getByTestId('sheet-handle')).toBeVisible();
    expect(await body.getAttribute('tabindex')).toBe('0');                              // UI-06: a scrolling body can be reached by keyboard
    expect(await body.evaluate((e) => getComputedStyle(e).overscrollBehaviorY)).toBe('contain');
    const bar = sheet.locator('.ds-sheet-actions');
    await expect(bar.getByTestId('gallery-form-save')).toBeVisible();                   // Save lives in the bar
    expect(await bar.evaluate((e) => getComputedStyle(e).position)).toBe('sticky');
    expect(await body.evaluate((e) => e.scrollHeight - e.clientHeight)).toBeGreaterThan(100);   // the sheet really scrolls here (the check is not vacuous)
    await body.evaluate((e) => { e.scrollTop = 0; });
    expect(Math.abs((await rect(bar)).bottom - (await rect(body)).bottom)).toBeLessThanOrEqual(1);   // at the top of the form the bar already sits at the bottom edge of the sheet
    await lastFieldReachable(page, page.getByTestId('gallery-field-8'), w);
    expect((await rect(page.getByTestId('gallery-after-bar'))).top).toBeGreaterThanOrEqual((await rect(bar)).bottom - 1);   // a line written after the bar is not drawn under it
    expect(await axeSerious(page)).toEqual([]);
    await page.getByTestId('sheet-close').click();
    await expect(sheet).toHaveCount(0);
  });

  test(`real sheet at ${w} px: the repeating-job form saves from the bar, its last field is reachable, axe`, async ({ page }) => {
    await page.setViewportSize({ width: w, height: h });
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await page.goto('/');
    await page.getByTestId('empty-state').locator('button').nth(1).click();
    await expect(page.getByTestId('today-counts')).toBeVisible();
    await page.getByTestId('tasks-counts').evaluate((el) => (el as HTMLElement).click());
    const sheet = page.locator('.ds-sheet');
    await expect(sheet.locator('h2')).toBeFocused();
    await page.getByTestId('rec-add').click();
    await page.getByTestId('rec-title').fill('Test');
    await expect(sheet.locator('.ds-sheet-actions').getByTestId('rec-save')).toBeVisible();
    expect(await sheet.locator('.ds-sheet-actions').evaluate((e) => getComputedStyle(e).position)).toBe('sticky');
    for (const id of ['rec-title', 'rec-day-1', 'rec-day-7']) {   // a field that takes focus scrolls clear of the bar (scroll-padding follows the bar's height)
      await page.locator('.ds-sheet-body').evaluate((e) => { e.scrollTop = 0; });
      const f = page.getByTestId(id);
      await f.evaluate((e) => { (document.activeElement as HTMLElement | null)?.blur(); (e as HTMLElement).focus({ preventScroll: true }); e.scrollIntoView({ block: 'nearest' }); });   // what Tab does: focus the field, then scroll the least that shows it (honours scroll-padding); blur first because focus() on the focused element scrolls nothing
      await expect.poll(async () => (await rect(f)).bottom <= (await rect(sheet.locator('.ds-sheet-actions'))).top, { message: `${id} is above the bar after focus()` }).toBe(true);
    }
    await lastFieldReachable(page, page.getByTestId('rec-title'), w);
    expect(await axeSerious(page)).toEqual([]);
    await page.getByTestId('rec-save').click();
    await expect(page.getByTestId('rec-rule')).toHaveCount(3);                          // the Demo's two examples + the one just saved: no feature lost
    await page.getByTestId('sheet-close').click();
    await expect(sheet).toHaveCount(0);
    await expect(page.getByTestId('tasks-counts')).toBeFocused();                       // focus returns to the button that opened the sheet
  });
}
