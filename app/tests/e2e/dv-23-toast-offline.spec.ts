import { expect, test, type Page } from '@playwright/test';
import { goTab } from './helpers/tabs';

// dv-23 (2/2): ONE notification component (Toast), the offline line is neutral (offline is normal in a field, never red), the sync status lives in the app-bar subtitle,
// and a toast never covers the sticky action bar, the tab bar or the «＋» (hata-156: the «＋» keeps its own place).
async function demo(page: Page, width: number): Promise<void> {
  await page.setViewportSize({ width, height: 667 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();     // load the Demo farm
  await expect(page.getByTestId('today-counts')).toBeVisible();
}
async function axeSerious(page: Page): Promise<string[]> {
  await page.evaluate(() => Promise.all(document.getAnimations().map((a) => a.finished)));
  const { default: AxeBuilder } = await import('@axe-core/playwright');
  const axe = await new AxeBuilder({ page }).analyze();
  return axe.violations.filter((v) => v.impact === 'serious' || v.impact === 'critical').map((v) => v.id);
}
/** The undo toast of a removed repeating job, with the jobs sheet still open. */
async function toastWithSheetOpen(page: Page): Promise<void> {
  await page.getByTestId('tasks-counts').evaluate((el) => (el as HTMLElement).click());
  await expect(page.locator('.ds-sheet')).toBeVisible();
  await page.getByTestId('rec-remove').first().click();
  await expect(page.getByTestId('toast')).toBeVisible();
}
type Box = { l: number; t: number; r: number; b: number };
const box = (page: Page, sel: string): Promise<Box> => page.locator(sel).first().evaluate((e) => { const r = e.getBoundingClientRect(); return { l: r.left, t: r.top, r: r.right, b: r.bottom }; });
const meet = (a: Box, b: Box): boolean => Math.min(a.r, b.r) - Math.max(a.l, b.l) > 0.5 && Math.min(a.b, b.b) - Math.max(a.t, b.t) > 0.5;

// (a) one component: the toast, the «ready offline» note and the undo all speak through the one live region
test('(a) every notification is announced by the one Toast live region (role status), one toast at a time', async ({ page }) => {
  await demo(page, 375);
  const live = page.getByTestId('toast-live');
  await expect(live).toHaveAttribute('role', 'status');
  await expect(live).toHaveAttribute('aria-live', 'polite');
  await toastWithSheetOpen(page);
  await expect(live).toContainText('Διαγράφηκε');
  await expect(page.locator('.toast')).toHaveCount(1);
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
  await expect(page.getByTestId('toast')).toHaveCount(0);
  await page.evaluate(() => window.__aloniTest?.offlineReady());      // the «ready offline» note was role="note": no screen reader heard it
  await expect(page.getByTestId('offline-ready')).toBeVisible();
  await expect(live).toContainText('Έτοιμο και χωρίς σήμα');
  await expect(page.getByTestId('offline-ready')).not.toHaveAttribute('role', 'note');
});

// (b) offline is not an error
for (const width of [320, 375]) {
  test(`(b) the offline line is neutral: no red, no blocked state, an icon (${width} px)`, async ({ page, context }) => {
    await demo(page, width);
    await context.setOffline(true);
    const line = page.getByTestId('sync-chip');
    await expect(line).toContainText('Εκτός σύνδεσης');
    await expect(line).toHaveAttribute('data-tone', 'neutral');
    await expect(line.locator('svg')).toBeVisible();
    expect(await line.getAttribute('class')).not.toMatch(/blocked|warn|error|danger/);
    const [bg, neutral, danger] = await line.evaluate((e) => {
      const probe = (v: string) => { const p = document.createElement('i'); p.style.background = `var(${v})`; document.body.append(p); const c = getComputedStyle(p).backgroundColor; p.remove(); return c; };
      return [getComputedStyle(e).backgroundColor, probe('--c-neutral-bg'), probe('--c-hold-fg')];
    });
    expect(bg, 'the neutral surface').toBe(neutral);
    expect(bg).not.toBe(danger);
    expect(await line.evaluate((e) => getComputedStyle(e).color), 'text is not the danger red').not.toBe(await line.evaluate(() => { const p = document.createElement('i'); p.style.color = 'var(--c-hold-fg)'; document.body.append(p); const c = getComputedStyle(p).color; p.remove(); return c; }));
    expect(await axeSerious(page)).toEqual([]);
    await context.setOffline(false);
  });
}

test('(b) offline with records waiting on the phone is still neutral (the data is safe on the phone)', async ({ page, context }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto('/');
  await page.evaluate(async () => !!(await navigator.serviceWorker.ready).active);
  await context.setOffline(true);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('input.input').nth(0).fill('Κάτω Κάμπος');
  await page.locator('input.input').nth(1).fill('0,625');
  await page.getByRole('button', { name: 'Παραλιακό' }).click();
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('toast')).toContainText('αποθηκεύτηκε');
  await expect(page.getByTestId('sync-chip')).toContainText('Αποθηκεύτηκε στο τηλέφωνο');
  await expect(page.getByTestId('sync-chip')).toHaveAttribute('data-tone', 'neutral');
});

// the sync status is a line in the app-bar subtitle, on every tab, not a band above the screen
test('the sync status sits under the app bar (subtitle), not as a band in the page, on Σήμερα, Αγροτεμάχια and Άλλα', async ({ page, context }) => {
  await demo(page, 375);
  await context.setOffline(true);
  for (const tab of ['today', 'parcels', 'more'] as const) {
    await goTab(page, tab);
    const line = page.getByTestId('sync-chip');
    await expect(line, tab).toBeVisible();
    await expect(line, tab).toHaveClass(/ds-appbar-sub/);
    expect(await line.evaluate((e) => e.parentElement?.tagName), `${tab}: not a direct band of <main> above the screen`).not.toBe('MAIN');
    expect(await page.getByTestId('sync-chip').count(), `${tab}: said once`).toBe(1);
    const bar = await box(page, '.ds-appbar'); const l = await box(page, '[data-testid=sync-chip]');
    expect(l.t, `${tab}: below the bar`).toBeGreaterThanOrEqual(bar.b - 0.5);
  }
  await context.setOffline(false);
});

// (c) a toast shares no pixel with the tab bar, the sticky action bar or the «＋» (where CSS puts it, before it hops)
for (const width of [320, 375]) {
  test(`(c) the toast covers neither the tab bar nor the «＋» at its place (${width} px)`, async ({ page }) => {
    await demo(page, width);
    await toastWithSheetOpen(page);
    await page.getByTestId('sheet-close').click();
    await expect(page.getByTestId('toast')).toBeVisible();
    const toast = await box(page, '[data-testid=toast]');
    expect(meet(toast, await box(page, 'nav.tabs')), 'tab bar').toBe(false);
    const fab = await page.getByTestId('quick-open').evaluate((e) => {
      const el = e as HTMLElement; const was = el.style.getPropertyValue('--fab-dy'); el.style.setProperty('--fab-dy', '0px');   // the «＋» where CSS puts it, before any hop
      const r = el.getBoundingClientRect(); el.style.setProperty('--fab-dy', was);
      return { l: r.left, t: r.top, r: r.right, b: r.bottom };
    });
    expect(meet(toast, fab), `toast ${JSON.stringify(toast)} vs «＋» ${JSON.stringify(fab)}`).toBe(false);
    expect(await axeSerious(page)).toEqual([]);
  });

  test(`(c) with a sheet open the toast sits clear of its sticky action bar and the tab bar (${width} px)`, async ({ page }) => {
    await demo(page, width);
    await toastWithSheetOpen(page);
    await page.getByTestId('rec-add').click();
    await page.getByTestId('rec-title').fill('Test');
    await expect(page.locator('.ds-sheet .ds-sheet-actions')).toBeVisible();
    await expect(page.getByTestId('toast')).toBeVisible();
    const toast = await box(page, '[data-testid=toast]');
    expect(meet(toast, await box(page, '.ds-sheet .ds-sheet-actions')), 'sticky action bar').toBe(false);
    expect(meet(toast, await box(page, 'nav.tabs')), 'tab bar').toBe(false);
    expect(toast.r, 'inside the screen').toBeLessThanOrEqual(width);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}
