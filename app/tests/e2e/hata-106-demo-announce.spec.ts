import AxeBuilder from '@axe-core/playwright';
import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

// hata-106 (a11y): ev-48 made a finished Demo load open Σήμερα, and the «loaded» line it used to show on the settings page left with it. A screen-reader user now hears it once on Σήμερα:
// a role=status region that is in the page BEFORE the text goes in (VoiceOver ignores a region that arrives with its text), the text once, nothing again on a later render, a tab change or a reload,
// and the focus goes to Σήμερα's heading (the settings button that had it is gone).
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

for (const button of ['demo-load', 'demo-season-load'] as const) {
  test(`${button}: Σήμερα announces «loaded» once (live region present before the text), focus on its heading`, async ({ page }) => {
    const errors = await iphone(page);
    const live = page.getByTestId('demo-loaded-live');
    await expect(live, 'the region exists before any Demo load').toHaveAttribute('role', 'status');
    await expect(live).toHaveText('');
    await page.evaluate(() => {      // the region node itself must be the one that gets the text (not a new node)
      const el = document.querySelector('[data-testid="demo-loaded-live"]');
      (window as unknown as { __live: unknown; __texts: string[] }).__live = el;
      (window as unknown as { __texts: string[] }).__texts = [];
      new MutationObserver(() => (window as unknown as { __texts: string[] }).__texts.push(el?.textContent ?? '')).observe(el as Node, { childList: true, characterData: true, subtree: true });
    });
    await openSettings(page);
    await page.getByTestId(button).click();
    await expect(page.locator('nav.tabs [data-tab="today"]')).toHaveAttribute('aria-current', 'page');
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await expect(live).toHaveText('Η επίδειξη φορτώθηκε.');
    await expect(page.getByTestId('demo-loaded-live')).toHaveCount(1);
    const same = await page.evaluate(() => (window as unknown as { __live: unknown }).__live === document.querySelector('[data-testid="demo-loaded-live"]'));
    expect(same, 'the region was not rebuilt').toBe(true);
    await expect.poll(() => page.evaluate(() => document.activeElement?.tagName + ':' + (document.activeElement?.closest('.today') ? 'today' : 'other'))).toBe('H1:today');
    const serious = (await new AxeBuilder({ page }).analyze()).violations.filter(({ impact }) => impact === 'serious' || impact === 'critical');
    expect(serious.map(({ id }) => id), 'axe on Σήμερα after the load').toEqual([]);
    // later renders do not say it again; leaving the tab empties it; coming back does not repeat it
    await page.locator('nav.tabs [data-tab="crops"]').click();
    await expect(live).toHaveText('');
    await page.locator('nav.tabs [data-tab="today"]').click();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await expect(live).toHaveText('');
    const texts = await page.evaluate(() => (window as unknown as { __texts: string[] }).__texts);
    expect(texts.filter((x) => x === 'Η επίδειξη φορτώθηκε.'), 'the text went in exactly once').toHaveLength(1);
    await page.reload();
    await expect(page.getByTestId('demo-banner')).toBeVisible();
    await expect(page.getByTestId('demo-loaded-live')).toHaveText('');
    expect(errors).toEqual([]);
  });
}

test('a failed load says nothing and stays on settings (demo-error is the alert)', async ({ page }) => {
  await page.route(/\/assets\/demo-load[^/]*\.js/, (route) => route.abort('failed'));
  await iphone(page);
  await openSettings(page);
  await page.getByTestId('demo-load').click();
  await expect(page.getByTestId('demo-error')).toHaveAttribute('role', 'alert');
  await expect(page.getByTestId('demo-loaded-live')).toHaveText('');
  await expect(page.getByTestId('demo-load')).toBeVisible();
});
