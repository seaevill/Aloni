import { expect, test } from '@playwright/test';

test.use({ viewport: { width: 375, height: 812 } });

// dv-28 (2/n), Ημερολόγιο σεζόν on the v2 components: the twelve months are ONE grouped list (a ds List of flat rows, 56 px at least), not twelve separate cards; none of the old `.card` is left, cards never nest.
// The numbers are not touched: each month still says «Σπορές · n» and «Συγκομιδές · n» (or «χωρίς καταγραφή») in the same order.
test('Ημερολόγιο σεζόν: twelve months are one v2 list of flat rows, no old cards, the same numbers', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-16T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('season-calendar-open').click();
  await expect(page.getByTestId('season-month')).toHaveCount(12);

  const shape = await page.evaluate(() => {
    const months = [...document.querySelectorAll<HTMLElement>('[data-testid="season-month"]')];
    return {
      inList: months.filter((m) => m.classList.contains('ds-lrow') && m.parentElement?.classList.contains('ds-list')).length,
      tall: months.filter((m) => m.getBoundingClientRect().height >= 56).length,
      legacy: document.querySelectorAll('[data-testid="season-calendar"] .card').length,
      nested: document.querySelectorAll('.ds-card .ds-card, .ds-list .ds-card, .ds-card .ds-list').length,
      lists: document.querySelectorAll('[data-testid="season-calendar"] .ds-list').length,
      texts: months.map((m) => (m.textContent ?? '').replace(/\s+/g, ' ').trim()),
    };
  });
  expect({ inList: shape.inList, tall: shape.tall, legacy: shape.legacy, nested: shape.nested, lists: shape.lists }).toEqual({ inList: 12, tall: 12, legacy: 0, nested: 0, lists: 1 });
  expect(shape.texts[0]).toMatch(/^Ιανουάριος/);
  expect(shape.texts[11]).toMatch(/^Δεκέμβριος/);
  for (const text of shape.texts) expect(text).toMatch(/Σπορές · (\d[\d.,]*|χωρίς καταγραφή)\s+Συγκομιδές · (\d[\d.,]*|χωρίς καταγραφή)$/);   // both counts are still said, in this order
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(375);
});
