// hata-97 (2026-12-02): runs inside the service worker (vite.config.ts → workbox.importScripts), next to Workbox's own install step.
// A phone can hold a previous version whose OWN start-up scripts (the entry and the modulepreloads named in its cached index.html) were stored as an
// HTML page during a deploy. That version can never start (only the logo), and its page holds no watchdog, so it cannot ask the owner anything.
// ONLY in that case this version skips the waiting step. In every other case it waits for the owner as always (T2, src/pwa/update.ts).
// It reads the service-worker cache only; it never touches IndexedDB, localStorage or the network, and never reloads a page.
(function (scope) {
  var JS_IN_HTML = /<(?:script|link)\b[^>]*\b(?:src|href)="(\/assets\/[^"]+\.js)"/g;
  /** true when a cached index.html names a start-up script whose cached answer is not JavaScript */
  async function previousVersionCannotStart(storage) {
    for (const name of await storage.keys()) {
      if (!name.startsWith('workbox-precache')) continue;
      const cache = await storage.open(name);
      const keys = await cache.keys();
      for (const page of keys.filter((r) => new URL(r.url).pathname === '/index.html')) {
        const html = await (await cache.match(page))?.text() ?? '';
        for (const m of html.matchAll(JS_IN_HTML)) {
          const req = keys.find((r) => new URL(r.url).pathname === m[1]);
          const res = req && await cache.match(req);
          if (res && !/javascript/i.test(res.headers.get('content-type') ?? '')) return true;
        }
      }
    }
    return false;
  }
  scope.__aloniPreviousVersionCannotStart = previousVersionCannotStart;
  scope.addEventListener('install', (event) => {
    event.waitUntil(previousVersionCannotStart(scope.caches).then((broken) => (broken ? scope.skipWaiting() : undefined), () => undefined));
  });
})(self);
