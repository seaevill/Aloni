import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';

test.use({ viewport: { width: 375, height: 812 } });

// dv-28 (3/n), Πληροφορίες on the v2 components: the controller form, the privacy notices (one card), the error report and the disclaimer are ds Cards; none of the old `.card` paragraphs is left, cards never nest,
// the view has ONE primary button («Αποθήκευση»). The legal texts are not touched: their wording is compared build against build in the PR (text dump); here none is dropped and the controller data is still named.
async function primaries(page: Page): Promise<string[]> {
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main .btn')]
    .filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
    .filter((b) => !b.classList.contains('secondary') && !b.classList.contains('quiet') && !b.classList.contains('danger') && !b.hasAttribute('disabled'))
    .map((b) => (b.textContent ?? '').trim()));
}

test('Πληροφορίες: ds Cards, no old .card paragraphs, one primary button, the legal texts unchanged', async ({ page }) => {
  await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  const inputs = page.locator('main input.input');
  await inputs.nth(0).fill('Μπόρα Δοκιμή');
  await inputs.nth(1).fill('Μέγαρα 1');
  await inputs.nth(2).fill('2100000000');
  await page.getByRole('button', { name: 'Αποθήκευση' }).first().click();
  await expect(page.getByTestId('info-privacy')).toContainText('Μπόρα Δοκιμή');

  const shape = await page.evaluate(() => {
    const id = (x: string) => document.querySelector(`[data-testid="${x}"]`);
    const inCard = (x: string) => id(x)?.closest('.ds-card') != null;
    return {
      legacy: document.querySelectorAll('main .card').length,
      nested: document.querySelectorAll('.ds-card .ds-card').length,
      inCards: ['invite-status', 'info-privacy', 'info-photos', 'info-contacts', 'error-count', 'info-disclaimer'].filter((x) => !inCard(x)),
      cards: document.querySelectorAll('main .ds-card').length,
    };
  });
  expect(shape).toEqual({ legacy: 0, nested: 0, inCards: [], cards: 4 });   // controller · privacy notices (three paragraphs, one card) · error report · disclaimer
  expect(await primaries(page)).toEqual(['Αποθήκευση']);
  await page.evaluate(() => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'x'; document.querySelector('main section')!.appendChild(b); });
  expect(await primaries(page)).toHaveLength(2);                                             // escape attempt: a second primary is seen by the same count

  const legal = await page.evaluate(() => ['info-privacy', 'info-photos', 'info-contacts', 'info-disclaimer'].map((x) => (document.querySelector(`[data-testid="${x}"]`)?.textContent ?? '').trim()));
  for (const text of legal) expect(text.length).toBeGreaterThan(40);                          // none of the four is dropped
  expect(legal[0]).toContain('Μέγαρα 1');                                                     // the privacy notice still names the controller as typed
});

// ev-64 (5/6), #1205: the first privacy paragraph sat ~35 px below the card's top edge, because the browser's default 16 px top margin of a <p> was added to the card's 16 px padding.
// The measure is the card's own: the first content of a ds Card starts at border + padding (1 + 16 = 17 px), the same as the controller card above it (its first element is a label with no margin).
test('Πληροφορίες: the privacy card has no empty band above its first paragraph (same top offset as the controller card)', async ({ page }) => {
  await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-info').click();
  await expect(page.getByTestId('info-privacy')).toBeVisible();
  const m = await page.evaluate(() => {
    const top = (card: string) => { const c = document.querySelector(`[data-testid="${card}"]`) as HTMLElement; const f = [...c.children].find((k) => { const r = k.getBoundingClientRect(); return r.width > 0 && r.height > 0; }) as HTMLElement; return f.getBoundingClientRect().top - c.getBoundingClientRect().top; };
    const gaps = [...document.querySelectorAll<HTMLElement>('[data-testid="info-privacy-card"] > p')].map((p, i, all) => (i === 0 ? 0 : p.getBoundingClientRect().top - all[i - 1].getBoundingClientRect().bottom));
    return { controller: top('info-controller'), privacy: top('info-privacy-card'), gaps };
  });
  expect(m.privacy).toBeLessThanOrEqual(m.controller);   // no more empty space above the first paragraph than above the controller form's first field
  expect(m.gaps.slice(1).every((g) => g >= 8)).toBe(true);  // escape attempt: «zero all margins» would glue the three notices together; the gaps between them stay
});
