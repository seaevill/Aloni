import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup } from './helpers/farm';
import { holdSettings, releaseSettings } from './helpers/hold-settings';

// hata-149b (bekçi #1142 SHOULD 1). The LOADING window of two cards: while the stored value has not been read yet (the phone's `settings` is held, nothing is refused) the card draws neither «none» nor the edit button;
// when the read ends they appear. «Failed» and «loading» are different states; the failed one is covered in read-refused-149d-display.spec.ts. A resilience test is never retried.
test.describe.configure({ retries: 0 });
test.use({ viewport: { width: 375, height: 812 }, serviceWorkers: 'block' });

async function leave(page: Page, errors: string[]): Promise<void> { await page.goto('about:blank'); expect(errors).toEqual([]); }

test('«ΚΑΕΚ» while its read is held: no «none», no edit button, no failure band yet; after the release both appear', async ({ page }) => {
  const errors = await iphone(page);
  await setup(page, true);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await expect(page.getByTestId('parcel-open').first()).toBeVisible();
  await holdSettings(page);
  await page.getByTestId('parcel-open').first().click();
  const card = page.getByTestId('kaek-card');
  await expect(card).toBeVisible();                                               // the card is drawn, its read is queued behind the held transaction
  await page.waitForTimeout(600);
  expect(await card.getByTestId('kaek-none').count()).toBe(0);                    // «no number» would be a claim about a number nobody has read
  expect(await card.getByTestId('kaek-edit').count()).toBe(0);                    // an edit button would offer to replace it
  expect(await card.getByTestId('kaek-unread').count()).toBe(0);                  // and it is not «failed» either: the 5 s cap has not passed
  await releaseSettings(page);
  await expect(card.getByTestId('kaek-none')).toBeVisible();                      // control: the same card, once read
  await expect(card.getByTestId('kaek-edit')).toBeVisible();
  await leave(page, errors);
});

test('«Πρόγραμμα λίπανσης» while its read is held: no «none» and no failure band yet; after the release «none» appears', async ({ page }) => {
  const errors: string[] = []; page.on('pageerror', (e) => errors.push(String(e))); page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  await page.clock.setFixedTime(new Date('2026-11-23T10:00:00Z'));
  await page.goto('/');
  await page.getByTestId('empty-state').locator('button').nth(1).click();
  await expect(page.getByTestId('today-counts')).toBeVisible();
  await page.locator('nav.tabs [data-tab="crops"]').click();
  await page.getByTestId('crop-open').filter({ hasText: 'Σπανάκι' }).click();
  await expect(page.getByTestId('detail-planting').first()).toBeVisible();
  await holdSettings(page);
  await page.getByTestId('detail-planting').first().click();
  const card = page.getByTestId('fert-plan').first();
  await expect(card).toBeVisible();
  await page.waitForTimeout(600);
  expect(await card.getByTestId('fert-none').count()).toBe(0);                    // «no plan» would be a claim about a plan nobody has read
  expect(await card.getByTestId('fert-unread').count()).toBe(0);
  await releaseSettings(page);
  await expect(card.getByTestId('fert-none')).toBeVisible();                      // control: nothing stored in the Demo → «none» is true once it is read
  await leave(page, errors);
});
