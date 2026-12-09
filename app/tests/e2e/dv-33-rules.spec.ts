import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { openSettings } from './helpers/tabs';

test.use({ viewport: { width: 375, height: 812 } });

// dv-33: the Ρυθμίσεις rule list says «Χωρίς έγκριση γεωπόνου…» ONCE above the list; each of the 16 rows is the rule's name and its status chip (icon + word + shape, dv-30). An unsigned rule is never drawn as signed,
// and its row keeps saying so. Signing, the on/off switch and the quiet hours are not touched (notifications.spec, read-refused-149-settings).
const SENTENCE = 'Χωρίς έγκριση γεωπόνου';

async function rows(page: Page) {
  return page.getByTestId('notify-rules').evaluate((box) => [...box.querySelectorAll<HTMLElement>('[data-notice]')].map((r) => {
    const chip = r.querySelector<HTMLElement>('[data-status]'); const name = r.querySelector<HTMLElement>('.rule-name');
    const cr = chip?.getBoundingClientRect(); const nr = name?.getBoundingClientRect();
    return {
      id: r.getAttribute('data-testid') ?? '', notice: r.getAttribute('data-notice') ?? '', status: chip?.getAttribute('data-status') ?? '', icon: chip?.querySelector('svg')?.getAttribute('data-icon') ?? '', word: (chip?.textContent ?? '').trim(),
      name: (name?.textContent ?? '').trim(), apart: !!cr && !!nr && (cr.left >= nr.right - 1 || cr.top >= nr.bottom - 1), height: Math.round(r.getBoundingClientRect().height),
    };
  }));
}

test('rule list: the sentence stands once above the list, every row is name + status chip, a row says unsigned', async ({ page }) => {
  const errors = await iphone(page);
  await openSettings(page);
  const card = page.getByTestId('notifications');
  const note = card.getByTestId('notify-rules-note');
  await expect(note).toBeVisible();
  await expect(note).toContainText(SENTENCE);
  const said = (await card.innerText()).split(SENTENCE).length - 1;
  expect(said, 'the sentence is on the screen once, not once per rule').toBe(1);
  const list = await rows(page);
  expect(list.length, 'one row per rule').toBeGreaterThanOrEqual(16);
  for (const r of list) {
    expect(r.notice, `${r.id}: no sign-off is recorded, so it is unsigned`).toBe('unsigned');
    expect(r.status, `${r.id}: drawn as unsigned`).toBe('unsigned');
    expect(r.icon, `${r.id}: its icon`).toBe('pen-off');
    expect(r.word, `${r.id}: the app's one word for «no agronomist signature» (same as on Αποθήκη and the spray flags)`).toBe('Χωρίς υπογραφή γεωπόνου');
    expect(r.name.length, `${r.id}: its name`).toBeGreaterThan(0);
    expect(r.apart, `${r.id}: name and status never run together (hata-23)`).toBe(true);
  }
  expect(await page.getByTestId('notify-rules').evaluate((e) => Math.round(e.getBoundingClientRect().height)), 'the rows were 1075 px (918 in the paper) with the sentence in each').toBeLessThanOrEqual(760);
  expect(errors).toEqual([]);
});

test('escape attempt: a signed rule is drawn differently from the 15 unsigned ones, and the sentence stays while any rule is unsigned', async ({ page }) => {
  await iphone(page);
  await page.waitForSelector('nav.tabs button');
  await expect.poll(() => page.evaluate(async () => (await indexedDB.databases()).some((d) => d.name === 'aloni' && (d.version ?? 0) > 1))).toBe(true);
  await page.evaluate(() => new Promise<void>((ok) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); tx.objectStore('settings').put({ key: 'rule_signoffs', value: { phi: { by: 'Δοκιμή', on: '2026-11-01' } } }); tx.oncomplete = () => { r.result.close(); ok(); }; }; }));
  await page.reload();
  await openSettings(page);
  await expect(page.getByTestId('notify-rules-note')).toBeVisible();                              // 15 rules are still unsigned
  const list = await rows(page);
  const phi = list.find((r) => r.id === 'rule-phi')!;
  expect(phi.notice, 'the signed rule is not «unsigned»').not.toBe('unsigned');
  expect(phi.status, 'and is not drawn with the unsigned marker').not.toBe('unsigned');
  const others = list.filter((r) => r.id !== 'rule-phi');
  expect(others.length, 'every other rule').toBe(list.length - 1);
  for (const r of others) expect({ n: r.notice, s: r.status, i: r.icon }, r.id).toEqual({ n: 'unsigned', s: 'unsigned', i: 'pen-off' });
});
