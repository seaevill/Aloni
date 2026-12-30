import type { BrowserContext, Route } from '@playwright/test';

/** Sends a routed call on to the test server and answers with its reply plus `extra` headers (read when the reply is in, not before).
 *  hata-187f / q-3k: a test may end with such a call in flight; closing then rejects it outside any test. Only that case (the route's owner closed AND one of
 *  the closer's two messages) is ignored: nobody is left to answer. «Request context disposed» is a plain close(); «Test ended.» is the runner closing at the
 *  end of a test. Everything else is thrown. `owner` is who has the route: the page for `page.route`, the context for `context.route`. */
export async function passThrough(owner: { isClosed(): boolean }, r: Route, extra: () => Record<string, string>) {
  try { const res = await r.fetch(); await r.fulfill({ response: res, headers: { ...res.headers(), ...extra() } }); }
  catch (e) { if (!(owner.isClosed() && e instanceof Error && /^route\.fetch: (Request context disposed|Test ended)\./.test(e.message))) throw e; }
}

/** Every call of this context passes through with `headers` added to the reply (csp.spec.ts). The owner is the CONTEXT: its routes outlive a closed page. */
export async function routeWithHeaders(context: BrowserContext, headers: Record<string, string>) {
  await context.route('**/*', (r) => passThrough(context, r, () => headers));
}
