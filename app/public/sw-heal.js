// hata-97 (2026-12-02): runs inside the service worker (vite.config.ts → workbox.importScripts), next to Workbox's own install step.
// A phone can hold a previous version whose OWN start-up scripts (the entry and the modulepreloads named in its cached index.html) were stored as an
// HTML page during a deploy. That version can never start (only the logo), and its page holds no watchdog, so it cannot ask the owner anything.
// ONLY in that case this version skips the waiting step. In every other case it waits for the owner as always (T2, src/pwa/update.ts).
// It reads the service-worker cache only; it never touches IndexedDB, localStorage or the network, and never reloads a page.
(function (scope) {
  var JS_IN_HTML = /<(?:script|link)\b[^>]*\b(?:src|href)="(\/assets\/[^"]+\.js)"/g;
  var isIndex = (r) => new URL(r.url).pathname === '/index.html';
  /** the cached index.html entries that exist right now (their keys carry Workbox's revision, so each version has its own) */
  async function indexPagesNow(storage) {
    var urls = new Set();
    for (const name of await storage.keys()) {
      if (!name.startsWith('workbox-precache')) continue;
      for (const r of (await (await storage.open(name)).keys()).filter(isIndex)) urls.add(r.url);
    }
    return urls;
  }
  /**
   * true when a cached index.html names a start-up script whose cached answer is not JavaScript.
   * `before` (optional): the index.html entries that existed BEFORE this version began to install. During an install Workbox writes the NEW version's own index.html into the same
   * cache, possibly before this check runs; only the entries in `before` (the previous version's) are read, so this version never judges itself. Without it, every entry is read.
   */
  async function previousVersionCannotStart(storage, before) {
    for (const name of await storage.keys()) {
      if (!name.startsWith('workbox-precache')) continue;
      const cache = await storage.open(name);
      const keys = await cache.keys();
      for (const page of keys.filter((r) => isIndex(r) && (!before || before.has(r.url)))) {
        const html = await (await cache.match(page))?.text() ?? '';
        for (const m of html.matchAll(JS_IN_HTML)) {
          const req = keys.find((r) => new URL(r.url).pathname === m[1]);
          const res = req && await cache.match(req);
          // a missing content-type is "unknown", not "broken": the rule must never fire on a healthy phone, and a stored HTML answer always names its type (text/html)
          const type = res && res.headers.get('content-type');
          if (type && !/javascript/i.test(type)) return true;
        }
      }
    }
    return false;
  }
  scope.__aloniPreviousVersionCannotStart = previousVersionCannotStart;
  // taken when the script is first read, before the install event and before Workbox writes anything: what is cached then belongs to the previous version
  var before = indexPagesNow(scope.caches).catch(() => new Set());
  scope.addEventListener('install', (event) => {
    event.waitUntil(before.then((pages) => previousVersionCannotStart(scope.caches, pages)).then((broken) => (broken ? scope.skipWaiting() : undefined), () => undefined));
  });
})(self);
