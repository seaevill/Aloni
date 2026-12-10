import { expect, test, type Page } from '@playwright/test';
import { iphone } from './helpers/iphone';
import { setup, spray } from './helpers/farm';

// Review follow-up S6 (docs/reviews/team/2026-11-25-independent-504-507.md), reshaped by dv-20: the separate «Τελευταίοι ψεκασμοί» list is gone, the sprayings are lines of the one Χρονολόγιο.
// A spraying of an ARCHIVED planting is no longer left out and explained: it stays in the Χρονολόγιο with its crop name and the tag «αρχειοθετημένη φύτευση» (the same tag the sowing and harvest lines carry).
const archiveAllPlantings = (page: Page) => page.evaluate(() => new Promise<void>((ok, bad) => {
  const o = indexedDB.open('aloni'); o.onerror = () => bad(new Error('open'));
  o.onsuccess = () => {
    const tx = o.result.transaction(['plantings'], 'readwrite');
    const store = tx.objectStore('plantings');
    const all = store.getAll();
    tx.oncomplete = () => ok();
    all.onsuccess = () => (all.result as Array<Record<string, unknown>>).forEach((p) => store.put({ ...p, deleted_at: new Date().toISOString() }));
  };
}));

const openParcel = async (page: Page) => {
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('parcel-open').first().click();
  await expect(page.getByTestId('timeline')).toBeVisible();
};

test('a spraying of an archived planting stays in the Χρονολόγιο with its crop and the archived tag; a current one has no tag; there is no separate list', async ({ page }) => {
  const errors = await iphone(page);
  await setup(page, true);
  await spray(page);
  await page.getByTestId('spray-save').click();
  await expect(page.getByTestId('spray-save')).toBeHidden();
  await openParcel(page);
  const line = page.getByTestId('timeline').locator('[data-testid="timeline-event"][data-kind="spray"]');
  await expect(line).toHaveCount(1);
  await expect(line).toContainText('Σπανάκι');                              // the crop it was sprayed on
  await expect(line).not.toContainText('αρχειοθετημένη φύτευση');            // current planting: no tag
  await expect(page.getByTestId('detail-spray')).toHaveCount(0);
  await archiveAllPlantings(page);
  await page.reload();
  await openParcel(page);
  await expect(line).toHaveCount(1);                                        // the history keeps what happened
  await expect(line).toContainText('Σπανάκι');
  await expect(line).toContainText('αρχειοθετημένη φύτευση');
  await expect(page.getByTestId('detail-sprays-archived')).toHaveCount(0);
  expect(errors).toEqual([]);
});
