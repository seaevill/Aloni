import { expect, type Page } from '@playwright/test';

/**
 * From any screen of a farm that already has a field: opens the Χωράφια tab, presses «Προσθήκη χωραφιού» (by its test id, not «the first big button») and fills the new field's name and area. Does not save.
 * q-2v / hata-148: no wait for the screen we left. Its scroll-restore loop used to run on after a tab switch and undid every scroll Playwright made to reveal the button; the app no longer starts it then.
 */
export async function fillNewParcel(page: Page, name: string, area: string): Promise<void> {
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('parcel-add').click();
  await expect(page.getByTestId('parcel-save')).toBeVisible();            // the form is open: the fields below are the form's, not the list's search box
  await page.getByLabel('Όνομα χωραφιού').fill(name);
  await page.getByLabel('Εμβαδόν').fill(area);
}
