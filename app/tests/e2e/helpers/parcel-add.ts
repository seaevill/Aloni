import { expect, type Page } from '@playwright/test';

/**
 * q-2v: the app's scroll-restore loop of the screen we are leaving (`useFormMode`, `back`): the Settings screen remembers the scroll it was opened at (356 px, below the fold of the Άλλα menu). When the person
 * leaves it for another tab, the loop calls `window.scrollTo(0, 356)` on EVERY frame for up to 40 frames (~0.7 s) until the page is that tall. A short page like Χωράφια clamps it to 189 px, so the loop never
 * succeeds and never stops early: every scroll Playwright makes to bring a button into view is undone within a frame. The add button sits at -62 px (above the view): Playwright scrolls it into view (scrollY 189 -> 0),
 * presses (pointerdown at y 155 on «Προσθήκη χωραφιού»), the next frame the loop yanks the page back to 189, the release lands on the field card that slid under the finger and the click goes to their common ancestor
 * (measured: pointerdown BUTTON.btn parcel-add at scrollY 0, pointerup BUTTON.row parcel-open at scrollY 189, click SECTION; 5/100 under load). The form never opens, and `input.input` .nth(0) is then the search box.
 * Nothing in the app says «the loop is over», so the test counts the loop's own calls: it presses only after `scrollTo` has been quiet for `frames` frames in a row. The press itself is the same press.
 */
export async function settleScrollDriver(page: Page, frames = 10): Promise<void> {
  await page.evaluate((n) => new Promise<void>((done) => {
    const w = window as unknown as { __scrollCalls?: number };
    let last = w.__scrollCalls ?? 0; let quiet = 0;
    const tick = (): void => {
      const now = w.__scrollCalls ?? 0;
      quiet = now === last ? quiet + 1 : 0; last = now;
      if (quiet >= n) done(); else requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }), frames);
}

/** Counts every `window.scrollTo` the page makes (its own and the app's), from here on. Call it BEFORE the tab click that leaves a scrolled screen. */
async function countScrollTo(page: Page): Promise<void> {
  await page.evaluate(() => {
    const w = window as unknown as { __scrollCalls?: number };
    if (w.__scrollCalls !== undefined) return;
    w.__scrollCalls = 0;
    const orig = window.scrollTo.bind(window) as (...a: unknown[]) => void;
    window.scrollTo = ((...a: unknown[]) => { w.__scrollCalls = (w.__scrollCalls ?? 0) + 1; orig(...a); }) as typeof window.scrollTo;
  });
}

/** From any screen of a farm that already has a field: opens the Χωράφια tab, presses «Προσθήκη χωραφιού» (by its test id, not «the first big button») and fills the new field's name and area. Does not save. */
export async function fillNewParcel(page: Page, name: string, area: string): Promise<void> {
  await countScrollTo(page);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await expect(page.getByTestId('parcel-add')).toBeAttached();            // the screen's own «the list is drawn» signal (the add button needs the rows): its cleanup of the screen we left has started
  await settleScrollDriver(page);
  await page.getByTestId('parcel-add').click();
  await expect(page.getByTestId('parcel-save')).toBeVisible();            // the form is open: the fields below are the form's, not the list's search box
  await page.getByLabel('Όνομα χωραφιού').fill(name);
  await page.getByLabel('Εμβαδόν').fill(area);
}
