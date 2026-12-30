import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Page, type Route } from '@playwright/test';
import { Server, mockFor, passThrough } from './helpers/mock-server';

// hata-187f (2): a call still being passed through by the mock when its test closed the phone was rejected with «route.fetch: Request context disposed»
// outside any test (CI, 2026-12-27: POST rpc/farm_weather): the run failed with every test green and the next test on that worker did not run.
// A regression here fails these tests with that very error: Playwright gives a route handler's rejection to the test that is running.
for (const closes of ['context', 'page'] as const) test(`a call still in flight when the ${closes} closes is not an error of the run`, async ({ browser }) => {
  let arrived!: () => void; const inFlight = new Promise<void>((ok) => { arrived = ok; });
  const silent = createServer(() => arrived());                                  // takes the call and never answers: in flight for as long as we like
  await new Promise<void>((ok) => silent.listen(0, '127.0.0.1', ok));
  const ctx = await browser.newContext(); const page = await ctx.newPage();
  await mockFor(page, new Server(), 'owner', 'bora@example.org');
  await page.goto('/');
  await page.evaluate((url) => { void fetch(url, { method: 'POST', mode: 'no-cors' }).catch(() => {}); }, `http://127.0.0.1:${(silent.address() as AddressInfo).port}/mock/silent`);
  await inFlight;
  if (closes === 'page') await page.close();
  await ctx.close();
  await (await browser.newContext()).close();                                    // a round trip to the browser, so the rejection has arrived while this test still runs
  silent.closeAllConnections(); silent.close();
});

// The escape attempts: nothing but that one case may be swallowed (fakes: a real handler's rejection cannot be caught from the test).
const phone = (closed: boolean) => ({ isClosed: () => closed }) as Page;
const failing = (message: string) => ({ fetch: () => Promise.reject(new Error(message)) }) as unknown as Route;
const DISPOSED = 'route.fetch: Request context disposed.';

test('the pass-through throws every other failure, also the disposed one while the page is open', async () => {
  await expect(passThrough(phone(false), failing(DISPOSED))).rejects.toThrow(DISPOSED);
  await expect(passThrough(phone(false), failing('route.fetch: connect ECONNREFUSED'))).rejects.toThrow('ECONNREFUSED');
  await expect(passThrough(phone(true), failing('route.fetch: connect ECONNREFUSED'))).rejects.toThrow('ECONNREFUSED');
  await expect(passThrough(phone(true), failing(DISPOSED))).resolves.toBeUndefined();
});
