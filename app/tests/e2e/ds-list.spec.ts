import { expect, test, type Page } from '@playwright/test';

// dv-12: card, grouped list and row (docs/design/v2/PLAN.md §3). A card has a 1 px border, no shadow and 16 px corners and never holds another card; a grouped list is a card with no padding;
// a row is at least 56 px (72 px on the worker screens), its divider is inset to the start of the text and the LAST row has no line under it. The first screen on the new components is Άλλα.
test.use({ viewport: { width: 375, height: 812 } });

const NEST_SEL = '.ds-card .ds-card, .ds-card .ds-list, .ds-list .ds-card, .ds-list .ds-list';

async function openMore(page: Page) {
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="more"]').click();
  await expect(page.getByTestId('more-menu')).toBeVisible();
}

test('Άλλα: three grouped lists, no card inside a card, every row >= 56 px, no line under the last row, dividers inset', async ({ page }) => {
  await openMore(page);
  const menu = page.getByTestId('more-menu');
  await expect(menu.locator('.ds-list')).toHaveCount(3);
  expect(await page.locator(NEST_SEL).count()).toBe(0);
  const rows = menu.locator('.ds-lrow');
  await expect(rows).toHaveCount(8);      // dv-11: Παραγγελίες and Πελάτες left Άλλα; dv-11b: Προβολή εργάτη moved to Ρυθμίσεις
  const facts = await rows.evaluateAll((els) => els.map((e) => {
    const cs = getComputedStyle(e); const before = getComputedStyle(e, '::before'); const after = getComputedStyle(e, '::after');
    return { id: e.getAttribute('data-testid'), h: e.getBoundingClientRect().height, bottom: cs.borderBottomWidth, shadow: cs.boxShadow, first: e.previousElementSibling === null, lineBefore: before.content !== 'none' && before.borderTopWidth === '1px', insetLeft: parseFloat(before.left), padLeft: parseFloat(cs.paddingLeft), after: after.content };
  }));
  for (const f of facts) {
    expect(f.h, `${f.id} height`).toBeGreaterThanOrEqual(56);
    expect(f.bottom, `${f.id}: nothing under the row`).toBe('0px');
    expect(f.shadow, `${f.id}: a row is flat`).toBe('none');
    expect(f.after, `${f.id}: no line after the row`).toBe('none');
    expect(f.lineBefore, `${f.id}: the divider sits between rows, never above the first`).toBe(!f.first);
    if (!f.first) expect(f.insetLeft, `${f.id}: the divider starts at the text, not at the edge`).toBeGreaterThan(f.padLeft);
  }
  const surface = await menu.locator('.ds-list').first().evaluate((e) => { const cs = getComputedStyle(e); return { border: cs.borderTopWidth, style: cs.borderTopStyle, radius: cs.borderTopLeftRadius, shadow: cs.boxShadow, pad: cs.paddingTop }; });
  expect(surface).toEqual({ border: '1px', style: 'solid', radius: '16px', shadow: 'none', pad: '0px' });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
  await page.getByTestId('open-info').click();                                                     // a row is one target: the whole row opens its screen
  await expect(menu).toBeHidden();
});

test('gallery: a card is bordered and flat with 16 px corners; a list row is one target; the worker row is 72 px', async ({ page }) => {
  await page.goto('/?ds-gallery');
  const list = page.getByTestId('gallery-list');
  await expect(list).toBeVisible();
  expect(await page.locator(NEST_SEL).count()).toBe(0);
  const card = await page.getByTestId('gallery-card').evaluate((e) => { const cs = getComputedStyle(e); return { border: cs.borderTopWidth, radius: cs.borderTopLeftRadius, shadow: cs.boxShadow }; });
  expect(card).toEqual({ border: '1px', radius: '16px', shadow: 'none' });
  const rows = list.locator('.ds-lrow');
  await expect(rows).toHaveCount(4);
  await expect(rows.nth(0)).toHaveJSProperty('tagName', 'BUTTON');                                 // goes somewhere: a button with a chevron
  await expect(rows.nth(0).locator('.ds-lrow-chevron')).toHaveCount(1);
  await expect(rows.nth(3)).toHaveJSProperty('tagName', 'DIV');                                    // shows a value only: not a button
  for (const h of await rows.evaluateAll((els) => els.map((e) => e.getBoundingClientRect().height))) expect(h).toBeGreaterThanOrEqual(56);
  const worker = await page.evaluate(() => {                                                       // the same list under the worker screen's wrapper
    const src = document.querySelector('[data-testid="gallery-list"] .ds-list')!;
    const w = document.createElement('div'); w.setAttribute('data-testid', 'worker-app'); document.body.append(w); w.append(src.cloneNode(true));
    return [...w.querySelectorAll('.ds-lrow')].map((e) => e.getBoundingClientRect().height);
  });
  expect(worker.length).toBe(4);
  for (const h of worker) expect(h).toBeGreaterThanOrEqual(72);
  await rows.nth(0).focus();                                                                       // the focus ring is drawn inside the row, so the list's rounded corners do not clip it
  expect(await rows.nth(0).evaluate((e) => parseFloat(getComputedStyle(e).outlineOffset))).toBeLessThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
