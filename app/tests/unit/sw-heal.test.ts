import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { describe, expect, it } from 'vitest';

// hata-97: public/sw-heal.js skips the waiting step ONLY when the previous version provably cannot start (one of ITS start-up scripts is stored as HTML).
const read = (p: string) => readFileSync(new URL(p, import.meta.url), 'utf8');
const script = read('../../public/sw-heal.js');
const ORIGIN = 'https://aloni.example';
const PRECACHE = `workbox-precache-v2-${ORIGIN}/`;
const page = (entry: string, preloads: string[]) => `<!doctype html><html><head><script src="/boot-watchdog.js" defer></script><script type="module" crossorigin src="${entry}"></script>${preloads.map((p) => `<link rel="modulepreload" crossorigin href="${p}">`).join('')}<link rel="stylesheet" crossorigin href="/assets/index-x.css"></head><body><div id="app"></div></body></html>`;
const js = 'text/javascript; charset=utf-8', html = 'text/html; charset=utf-8';

type Entry = [path: string, type: string | null, body?: string];   // a null type = a response with no content-type header at all (a Response with a string body would add text/plain itself)
/** A Cache Storage stand-in holding real Request/Response objects (keys carry Workbox's revision parameter like the real precache). */
function storage(caches: Record<string, Entry[]>) {
  const open = (name: string) => {
    const entries = (caches[name] ?? []).map(([path, type, body]) => [new Request(`${ORIGIN}${path}${path.endsWith('.html') ? '?__WB_REVISION__=abc' : ''}`), () => (type === null ? new Response(null) : new Response(body ?? '', { headers: { 'content-type': type } }))] as const);
    return { keys: async () => entries.map(([r]) => r), match: async (r: Request) => entries.find(([k]) => k.url === r.url)?.[1]() };
  };
  return { keys: async () => Object.keys(caches), open: async (name: string) => open(name) };
}
/** Loads the script the way the service worker does and returns its detector and what its install step did. */
function load(caches: Record<string, Entry[]>) {
  const listeners: Record<string, (e: unknown) => void> = {};
  let skipped = 0;
  const self = { caches: storage(caches), addEventListener: (t: string, f: (e: unknown) => void) => { listeners[t] = f; }, skipWaiting: async () => { skipped++; }, __aloniPreviousVersionCannotStart: undefined as unknown as (s: unknown) => Promise<boolean> };
  runInNewContext(script, { self, URL });
  const install = async () => { let p: Promise<unknown> = Promise.resolve(); listeners.install({ waitUntil: (x: Promise<unknown>) => { p = x; } }); await p; return skipped; };
  return { cannotStart: () => self.__aloniPreviousVersionCannotStart(self.caches), install };
}
const old = (store: string): Entry[] => [['/index.html', html, page('/assets/index-B.js', ['/assets/store-B.js', '/assets/time-B.js'])], ['/assets/index-B.js', js], ['/assets/store-B.js', store], ['/assets/time-B.js', js], ['/assets/Money-B.js', js]];

describe('sw-heal: skip the waiting step only for a previous version that cannot start (hata-97)', () => {
  it('a start-up script (modulepreload) stored as HTML: cannot start, the install skips waiting', async () => {
    const sw = load({ [PRECACHE]: old(html) });
    expect(await sw.cannotStart()).toBe(true);
    expect(await sw.install()).toBe(1);
  });
  it('the entry script itself stored as HTML: cannot start', async () => {
    const entries = old(js); entries[1] = ['/assets/index-B.js', html];
    expect(await load({ [PRECACHE]: entries }).cannotStart()).toBe(true);
  });
  it('a healthy previous version: waits (no skipWaiting)', async () => {
    const sw = load({ [PRECACHE]: old(js) });
    expect(await sw.cannotStart()).toBe(false);
    expect(await sw.install()).toBe(0);
  });
  it('only a lazy screen stored as HTML: the app still starts, so it waits', async () => {
    const entries = old(js); entries[4] = ['/assets/Money-B.js', html];
    expect(await load({ [PRECACHE]: entries }).install()).toBe(0);
  });
  it('only a stylesheet stored as HTML: the app still starts, so it waits', async () => {
    expect(await load({ [PRECACHE]: [...old(js), ['/assets/index-x.css', html]] }).install()).toBe(0);
  });
  it('first install (no precache yet), other caches, or a start-up script not cached: waits', async () => {
    expect(await load({}).install()).toBe(0);
    expect(await load({ 'map-tiles': [['/assets/store-B.js', html]] }).install()).toBe(0);
    expect(await load({ [PRECACHE]: old(js).filter(([p]) => p !== '/assets/store-B.js') }).install()).toBe(0);
  });
  it('hata-97 follow-up (a): the installing version\'s OWN index.html, written by the install during the race, is never judged: only the previous version counts', async () => {
    const caches: Record<string, Entry[]> = { [PRECACHE]: old(js) };                       // the previous version is healthy
    const sw = load(caches);
    await new Promise((r) => setTimeout(r, 0));                                            // the start-up snapshot is taken before the install event
    // the install of the NEW version now writes its own page and scripts (revision «new»), and the deploy race stored its start-up script as HTML
    caches[PRECACHE].push(['/index.html?__WB_REVISION__=new', html, page('/assets/index-N.js', [])], ['/assets/index-N.js', html]);
    expect(await sw.install()).toBe(0);
  });
  it('hata-97 follow-up (a): a broken PREVIOUS version still skips, even when the new version has already written its own healthy entries', async () => {
    const caches: Record<string, Entry[]> = { [PRECACHE]: old(html) };
    const sw = load(caches);
    await new Promise((r) => setTimeout(r, 0));
    caches[PRECACHE].push(['/index.html?__WB_REVISION__=new', html, page('/assets/index-N.js', [])], ['/assets/index-N.js', js]);
    expect(await sw.install()).toBe(1);
  });
  it('hata-97 follow-up (b): a cached start-up script with NO content-type header is unknown, not broken: waits', async () => {
    const entries = old(js); entries[2] = ['/assets/store-B.js', null];
    const sw = load({ [PRECACHE]: entries });
    expect(await sw.cannotStart()).toBe(false);
    expect(await sw.install()).toBe(0);
    // the same page with a header that says HTML is still broken (the absent header changes nothing else)
    entries[2] = ['/assets/store-B.js', html];
    expect(await load({ [PRECACHE]: entries }).cannotStart()).toBe(true);
  });
  it('a failing cache never blocks the install and never skips waiting', async () => {
    const listeners: Record<string, (e: unknown) => void> = {}; let skipped = 0; let p: Promise<unknown> = Promise.resolve();
    const self = { caches: { keys: () => Promise.reject(new Error('quota')) }, addEventListener: (t: string, f: (e: unknown) => void) => { listeners[t] = f; }, skipWaiting: async () => { skipped++; } };
    runInNewContext(script, { self, URL });
    listeners.install({ waitUntil: (x: Promise<unknown>) => { p = x; } });
    await expect(p).resolves.toBeUndefined();
    expect(skipped).toBe(0);
  });
  it('reads the service-worker cache only: no records, no network, no reload', () => {
    const code = script.replace(/^\s*\/\/.*$/gm, '');
    for (const forbidden of [/indexedDB/i, /localStorage/, /sessionStorage/, /fetch\(/, /navigate\(/, /reload\(/, /clients\./, /\.put\(/, /\.delete\(/]) expect(code).not.toMatch(forbidden);
  });
  it('is loaded by the service worker and always re-checked by the browser, like the watchdog', () => {
    expect(read('../../vite.config.ts')).toMatch(/importScripts: \['sw-heal\.js'\]/);
    expect(read('../../public/_headers')).toMatch(/^\/sw-heal\.js\n {2}Cache-Control: no-cache$/m);
  });
});
