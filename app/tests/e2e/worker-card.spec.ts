import { expect, test } from '@playwright/test';
import { iphone } from './helpers/iphone';

test.use({ viewport: { width: 375, height: 812 } });

test('Άλλα → Εργάτες: a name opens the card (name, surname, phone, no birth date) and what is saved stays', async ({ page }) => {
  await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-workers').click();
  await page.getByTestId('worker-name').fill('Γιώργος');
  await page.getByTestId('worker-add').click();
  await page.getByTestId('worker-open').first().click();
  const card = page.getByTestId('worker-card');
  await expect(card).toBeVisible();
  await expect(card).not.toContainText(/γέννηση|doğum|birth/i);
  await card.getByTestId('wcard-surname').fill('Παπαδόπουλος');
  await card.getByTestId('wcard-phone').fill('6911111111');
  await card.getByTestId('wcard-save').click();
  await expect(card.getByTestId('wcard-saved')).toBeVisible();
  await card.getByTestId('sheet-close').click();
  await page.getByTestId('worker-open').first().click();
  await expect(page.getByTestId('wcard-phone')).toHaveValue('6911111111');
});

// hata-16: the privacy notice says «other data is deleted when the working relationship ends». Archiving a worker erases the card (surname, phone); the undo brings it back.
const cardKeys = (page: import('@playwright/test').Page): Promise<string[]> => page.evaluate(() => new Promise<string[]>((res, rej) => {
  const o = indexedDB.open('aloni'); o.onerror = () => rej(new Error('open'));
  o.onsuccess = () => { const r = o.result.transaction('settings').objectStore('settings').getAllKeys(); r.onsuccess = () => { o.result.close(); res((r.result as string[]).filter((k) => k.startsWith('worker_card:'))); }; };
}));

test('Άλλα → Εργάτες: archiving a worker erases the card from this phone; Αναίρεση brings it back', async ({ page }) => {
  await iphone(page);
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-workers').click();
  await page.getByTestId('worker-name').fill('Γιώργος');
  await page.getByTestId('worker-add').click();
  await page.getByTestId('worker-open').first().click();
  const card = page.getByTestId('worker-card');
  await card.getByTestId('wcard-surname').fill('Παπαδόπουλος');
  await card.getByTestId('wcard-phone').fill('6911111111');
  await card.getByTestId('wcard-save').click();
  await expect(card.getByTestId('wcard-saved')).toBeVisible();
  await card.getByTestId('sheet-close').click();
  expect(await cardKeys(page)).toHaveLength(1);
  await page.getByTestId('worker').first().getByRole('button', { name: 'Αρχειοθέτηση' }).click();
  await expect(page.getByTestId('toast')).toContainText('αρχειοθετήθηκε');
  await expect.poll(() => cardKeys(page)).toHaveLength(0);
  await page.getByTestId('toast').getByRole('button', { name: 'Αναίρεση' }).click();
  await expect.poll(() => cardKeys(page)).toHaveLength(1);
  await page.getByTestId('worker-open').first().click();
  await expect(page.getByTestId('wcard-phone')).toHaveValue('6911111111');
});
