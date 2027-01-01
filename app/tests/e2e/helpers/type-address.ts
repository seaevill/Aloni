import { expect, type Page } from '@playwright/test';

/** «Typing the address»: the app is closed (a blank page), then started again at that address. Writing `location.hash` into the running app and reloading did not do that (q-3h):
 *  the write is a popstate, so with a sheet open it acted as Back and the typed address was gone before the reload (the «notices/owner» case tested nothing);
 *  and right after a refusal the app's late address effect (App.tsx) could strip the next typed address, so her own bell never opened (main red, 4da0867). */
export async function typeAddress(page: Page, hash: string) {
  const url = page.url().split('#')[0] + hash;
  await page.addInitScript(() => { (window as unknown as { __bootHash?: string }).__bootHash ??= location.hash; });      // the address this load of the app STARTED with
  await page.goto('about:blank');
  await page.goto(url);
  expect(await page.evaluate(() => (window as unknown as { __bootHash: string }).__bootHash), 'the app was started with the typed address').toBe(hash);
}
