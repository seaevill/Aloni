// QA 4: Chromium emulation of a mid-range phone: CPU 4× slower (Emulation.setCPUThrottlingRate) and DevTools «Fast 3G» (562.5 ms RTT, 1.44 Mbit/s down, 675 kbit/s up).
// NOT an iPhone and NOT Safari. Production build on 127.0.0.1:4812 (vite preview: NO compression; gzip sizes computed separately).
// «Σήμερα shows real content» = the h1 reads «Σήμερα» AND the screen body is drawn: the empty state (new phone) or the Today counts / cut block (Demo farm).
import { chromium } from 'playwright';
import { mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';
const S = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/qa';
const DIST = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/wt-qa/app/dist';
const BASE = 'http://127.0.0.1:4812/';
const FAST3G = { offline: false, latency: 562.5, downloadThroughput: (1.6 * 1000 * 1000 / 8) * 0.9, uploadThroughput: (750 * 1000 / 8) * 0.9 };
const RUNS = 3;

const probe = () => {
  window.__qa = { content: undefined };
  const check = () => {
    const h1 = document.querySelector('h1');
    const body = document.querySelector('[data-testid="empty-state"], [data-testid="today-counts"], [data-testid="cut"]');
    if (h1 && /Σήμερα/.test(h1.textContent || '') && body && window.__qa.content === undefined) window.__qa.content = performance.now();
  };
  new MutationObserver(check).observe(document, { subtree: true, childList: true, characterData: true });
};

async function open(dir) {
  const ctx = await chromium.launchPersistentContext(dir, { executablePath: '/usr/bin/google-chrome', viewport: { width: 375, height: 812 }, locale: 'el-GR', timezoneId: 'Europe/Athens' });
  await ctx.addInitScript(() => { try { localStorage.setItem('onboarding_seen', '1'); } catch { /* */ } });
  await ctx.addInitScript(probe);
  return ctx;
}

async function measure(ctx, label) {
  const page = ctx.pages()[0] ?? await ctx.newPage();
  const cdp = await ctx.newCDPSession(page);
  await cdp.send('Network.enable');
  await cdp.send('Network.emulateNetworkConditions', FAST3G);
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 4 });
  const reqs = new Map();
  cdp.on('Network.responseReceived', (e) => reqs.set(e.requestId, { url: e.response.url, type: e.type, fromSW: e.response.fromServiceWorker, fromCache: e.response.fromDiskCache, bytes: 0 }));
  cdp.on('Network.loadingFinished', (e) => { const r = reqs.get(e.requestId); if (r) r.bytes = e.encodedDataLength; });
  await page.goto(BASE, { waitUntil: 'commit' });
  await page.waitForFunction(() => window.__qa && window.__qa.content !== undefined, null, { timeout: 120000, polling: 100 });
  const t = await page.evaluate(() => { const n = performance.getEntriesByType('navigation')[0]; const fcp = performance.getEntriesByName('first-contentful-paint')[0]; return { content: Math.round(window.__qa.content), fcp: fcp ? Math.round(fcp.startTime) : null, dcl: Math.round(n.domContentLoadedEventEnd), controlled: !!navigator.serviceWorker.controller }; });
  await page.waitForTimeout(500);
  const list = [...reqs.values()];
  const sum = (types) => list.filter((r) => types.includes(r.type)).reduce((a, r) => a + r.bytes, 0);
  const res = { label, ...t, jsBytesNet: sum(['Script']), cssBytesNet: sum(['Stylesheet']), allBytesNet: list.reduce((a, r) => a + r.bytes, 0), requests: list.length, fromSW: list.filter((r) => r.fromSW).length };
  await cdp.send('Emulation.setCPUThrottlingRate', { rate: 1 });
  await cdp.send('Network.emulateNetworkConditions', { offline: false, latency: 0, downloadThroughput: -1, uploadThroughput: -1 });
  return { page, res };
}

const results = [];
for (let i = 0; i < RUNS; i += 1) {
  const dir = mkdtempSync(`${S}/prof-perf-`);
  // cold: a phone that never opened the app (no cache, no service worker), empty farm
  let ctx = await open(dir);
  let { page, res } = await measure(ctx, 'cold, new phone, empty farm');
  results.push(res);
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForTimeout(3000);   // let the precache finish
  await ctx.close();
  // warm: same phone, service worker installed, empty farm (fresh browser process = an app reopened)
  ctx = await open(dir);
  ({ page, res } = await measure(ctx, 'warm (SW cache), empty farm'));
  results.push(res);
  // load the Demo farm (unthrottled), then measure a warm open with real data on Σήμερα
  await page.locator('nav.tabs [data-tab="more"]').click(); await page.getByTestId('open-settings').click();
  await page.getByRole('button', { name: 'Φόρτωση επίδειξης' }).click(); await page.getByText('Η επίδειξη φορτώθηκε').first().waitFor();
  await page.locator('nav.tabs [data-tab="today"]').click();
  await page.waitForTimeout(1000);
  await ctx.close();
  ctx = await open(dir);
  ({ page, res } = await measure(ctx, 'warm (SW cache), Demo farm data'));
  results.push(res);
  await ctx.close();
}
const by = {};
for (const r of results) (by[r.label] ??= []).push(r);
const med = (a) => { const s = [...a].sort((x, y) => x - y); return s[Math.floor(s.length / 2)]; };
const table = Object.entries(by).map(([label, rs]) => ({ label, runs: rs.length, contentMs: rs.map((r) => r.content), contentMedian: med(rs.map((r) => r.content)), fcpMedian: med(rs.map((r) => r.fcp ?? 0)), jsKB: Math.round(med(rs.map((r) => r.jsBytesNet)) / 1024), cssKB: Math.round(med(rs.map((r) => r.cssBytesNet)) / 1024), allKB: Math.round(med(rs.map((r) => r.allBytesNet)) / 1024), requests: med(rs.map((r) => r.requests)), controlled: rs.map((r) => r.controlled) }));
// what the first screen needs, gzip (what a CDN would send), from index.html and the dist folder
const html = readFileSync(join(DIST, 'index.html'), 'utf8');
const first = [...html.matchAll(/assets\/([^"']+\.(?:js|css))/g)].map((m) => m[1]);
const gz = (f) => gzipSync(readFileSync(join(DIST, 'assets', f))).length;
const raw = (f) => readFileSync(join(DIST, 'assets', f)).length;
const all = readdirSync(join(DIST, 'assets'));
const firstJs = first.filter((f) => f.endsWith('.js')); const firstCss = first.filter((f) => f.endsWith('.css'));
const sizes = { firstScreenJsRawKB: Math.round(firstJs.reduce((a, f) => a + raw(f), 0) / 1024), firstScreenJsGzipKB: Math.round(firstJs.reduce((a, f) => a + gz(f), 0) / 1024), firstScreenCssGzipKB: Math.round(firstCss.reduce((a, f) => a + gz(f), 0) / 1024), allJsGzipKB: Math.round(all.filter((f) => f.endsWith('.js')).reduce((a, f) => a + gz(f), 0) / 1024), allCssGzipKB: Math.round(all.filter((f) => f.endsWith('.css')).reduce((a, f) => a + gz(f), 0) / 1024) };
const out = { conditions: { cpuSlowdown: 4, network: 'DevTools Fast 3G (562.5 ms RTT, 1.44 Mbit/s down, 0.675 Mbit/s up)', browser: 'Chromium (headless) — NOT an iPhone', server: 'vite preview, no compression' }, table, sizes, raw: results };
writeFileSync(`${S}/out/perf.json`, JSON.stringify(out, null, 2));
console.log(JSON.stringify({ table, sizes }, null, 2));
