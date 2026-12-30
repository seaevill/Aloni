import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import { expect, test, type Route } from '@playwright/test';
import { passThrough, routeWithHeaders } from './helpers/pass-through';

// q-3k: csp.spec.ts passes every call on through `context.route`; a call in flight when its CONTEXT closes is rejected outside any test.
// The message is the closer's: «Request context disposed» after a plain close(), «Test ended.» when the runner closes at the end of a test
// (lib/index.js passes that reason). A regression fails these tests with that very error.
for (const reason of [undefined, 'Test ended.']) test(`a call still in flight when its context closes (${reason ?? 'plain close'}) is not an error of the run`, async ({ browser }) => {
  let arrived!: () => void; const inFlight = new Promise<void>((ok) => { arrived = ok; });
  const server = createServer((q, s) => {                                        // answers the page, takes «/silent» and never answers it
    if (q.url === '/') { s.setHeader('content-type', 'text/html'); s.end('<p>q-3k</p>'); } else if (q.url === '/silent') arrived(); else s.end();
  });
  await new Promise<void>((ok) => server.listen(0, '127.0.0.1', ok));
  const ctx = await browser.newContext({ serviceWorkers: 'block' });
  await routeWithHeaders(ctx, { 'x-q3k': 'yes' });
  const page = await ctx.newPage();
  expect((await page.goto(`http://127.0.0.1:${(server.address() as AddressInfo).port}/`))!.headers()['x-q3k']).toBe('yes');
  await page.evaluate(() => { void fetch('/silent').catch(() => {}); });
  await inFlight;
  await page.close();                                                            // not enough to end the call: the context's request lives on (hence the context is asked, not the page)
  expect(ctx.isClosed()).toBe(false);
  await ctx.close(reason ? { reason } : {});
  await (await browser.newContext()).close();                                    // a round trip to the browser, so the rejection has arrived while this test still runs
  server.closeAllConnections(); server.close();
});

// The escape attempts: nothing but a closed owner together with one of those two messages may be swallowed (fakes, as in live-hata-187f).
const owner = (closed: boolean) => ({ isClosed: () => closed });
const failing = (message: string) => ({ fetch: () => Promise.reject(new Error(message)) }) as unknown as Route;
const pass = (closed: boolean, message: string) => passThrough(owner(closed), failing(message), () => ({}));

test('the pass-through throws every other failure, also the closing messages while the context is open', async () => {
  for (const closing of ['route.fetch: Request context disposed.', 'route.fetch: Test ended.']) {
    await expect(pass(false, closing)).rejects.toThrow(closing);
    await expect(pass(true, closing)).resolves.toBeUndefined();
  }
  for (const other of ['route.fetch: connect ECONNREFUSED', 'route.fetch: Test timeout of 30000ms exceeded.', 'route.fulfill: Test ended.', 'Fetch failed. Test ended.'])
    await expect(pass(true, other)).rejects.toThrow(other);
});
