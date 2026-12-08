import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';

test.use({ viewport: { width: 375, height: 812 } });

// dv-28 (1/n), Εργάτες on the v2 components: the add form and every worker are a ds Card, a worker's name is ONE flat 56 px row with the chevron (the whole row opens the card), none of the old
// `.card` / `.row` / `.chev` classes is left, cards never nest, and the view has ONE primary button. Roster, card, archive and undo keep their own specs (workers.spec, worker-card.spec).
async function primaries(page: Page): Promise<string[]> {
  return page.evaluate(() => [...document.querySelectorAll<HTMLElement>('main [data-testid="workers"] .btn')]
    .filter((b) => { const r = b.getBoundingClientRect(); return r.width > 0 && r.height > 0; })
    .filter((b) => !b.classList.contains('secondary') && !b.classList.contains('quiet') && !b.classList.contains('danger') && !b.hasAttribute('disabled'))
    .map((b) => (b.getAttribute('data-testid') ?? '') + ' ' + (b.textContent ?? '').trim()));
}

test('Εργάτες: add form and workers are v2 cards, a name is one 56 px row with a chevron, one primary button, no old classes', async ({ page }) => {
  await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-workers').click();
  for (const [i, name] of ['Γιώργος', 'Νίκος'].entries()) {
    await page.getByTestId('worker-name').fill(name); await page.getByTestId('worker-add').click();
    await expect(page.getByTestId('worker')).toHaveCount(i + 1);                              // the box is emptied after the write: wait for the row before typing the next name
    await expect(page.getByTestId('worker-name')).toHaveValue('');
  }

  const form = await page.evaluate(() => {
    const card = (id: string) => document.querySelector(`[data-testid="${id}"]`)?.closest('.ds-card')?.getAttribute('data-testid') ?? null;
    return { name: card('worker-name'), add: card('worker-add') };
  });
  expect(form).toEqual({ name: 'workers-add', add: 'workers-add' });                         // the form is one v2 card

  const shape = await page.evaluate(() => [...document.querySelectorAll<HTMLElement>('[data-testid="worker"]')].map((w) => {
    const open = w.querySelector<HTMLElement>('[data-testid="worker-open"]');
    const h = open?.getBoundingClientRect().height ?? 0;
    return {
      card: w.classList.contains('ds-card'), legacy: w.matches('.card') || !!w.querySelector('.card, .row, .chev'), nested: !!w.querySelector('.ds-card'),
      row: open?.classList.contains('ds-row') ?? false, tall: h >= 56, chevron: !!open?.querySelector('.ds-row-chevron'), text: (open?.textContent ?? '').trim(), label: open?.getAttribute('aria-label') ?? '',
    };
  }));
  expect(shape.map((s) => s.text).sort()).toEqual(['Γιώργος', 'Νίκος']);                  // the row is the name (the chevron says it opens)
  expect(shape.map((s) => s.label).sort()).toEqual(['Γιώργος – άνοιγμα κάρτας', 'Νίκος – άνοιγμα κάρτας']);   // and keeps saying what it does to a screen reader
  for (const s of shape) expect({ ...s, text: '', label: '' }).toEqual({ card: true, legacy: false, nested: false, row: true, tall: true, chevron: true, text: '', label: '' });
  expect(await page.locator('.ds-card .ds-card').count()).toBe(0);

  expect(await primaries(page)).toEqual(['worker-add Προσθήκη εργάτη']);                      // one primary: «Προσθήκη εργάτη»
  await page.evaluate(() => { const b = document.createElement('button'); b.className = 'btn'; b.textContent = 'x'; document.querySelector('[data-testid="workers"]')!.appendChild(b); });
  expect(await primaries(page)).toHaveLength(2);                                             // escape attempt: a second primary is seen by the same count

  const box = (await page.getByTestId('worker-open').first().boundingBox())!;
  await page.getByTestId('worker-open').first().click({ position: { x: box.width - 6, y: box.height / 2 } });   // the far end of the row (past the chevron) opens the card, not just the name
  await expect(page.getByTestId('worker-card')).toBeVisible();
});
