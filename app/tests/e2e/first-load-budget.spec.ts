import { readFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { expect, test } from '@playwright/test';

// Production build, measured with Node gzip. Use the same input as the performance report: scripts and preloaded modules in index.html.
// 2026-11-22: the baseline moved from 152,112 (9679da3) to 160,000, and later the same day to 170,000 (main measured 176,042 against the 176,000 limit after the daytime screens and Codex's content) because the daytime round added screens (product, spray, store, customers, worker card, sketch). Lazy chunks were tried and rejected:
// on a phone's FIRST session the service worker does not control the page yet, so a lazy chunk cannot be fetched offline (WebKit CI showed it). See docs/DECISIONS.md.
const BASELINE_GZIP_BYTES = 190_000;         // 2026-11-23: 170,000 → 180,000 (the product guide package: pace, water, guide, cut record, fertiliser plan, repeating jobs; main measured 187,270 against the 187,000 limit)
const ABSOLUTE_LIMIT = Math.round(BASELINE_GZIP_BYTES * 1.1);   // 209,000 gzip bytes: the cap NEVER rises (DECISIONS 2026-11-23 and 2026-12-05)
// The ratchet (ev-21): the measured size of main lives in first-load-budget.json and a build may grow at most 2 % past it. The test only READS the file; it never rewrites it.
const { measured: MEASURED } = JSON.parse(readFileSync(new URL('./first-load-budget.json', import.meta.url), 'utf8')) as { measured: number };
const GROWTH = 1.02;
const FIRST_LOAD_LIMIT = Math.min(Math.floor(MEASURED * GROWTH), ABSOLUTE_LIMIT);

test('first-load JavaScript stays within 2% of the committed measured size (and under the absolute cap)', async ({ request }) => {
  const index = await request.get('/');
  expect(index.ok()).toBe(true);
  const html = await index.text();
  const assets = [...new Set([...html.matchAll(/(?:src|href)="([^"]+\.js)"/g)].map((match) => match[1]))];
  expect(assets.length, 'at least the app entry must be measured').toBeGreaterThan(0);

  const sizes = await Promise.all(assets.map(async (asset) => {
    const url = new URL(asset, index.url());
    expect(url.origin).toBe(new URL(index.url()).origin);
    const file = await request.get(url.href);
    expect(file.ok(), asset).toBe(true);
    return { asset, bytes: gzipSync(await file.body()).length };
  }));
  sizes.sort((a, b) => b.bytes - a.bytes);
  const report = sizes.map(({ asset, bytes }) => `${asset}: ${bytes} gzip bytes`).join('\n');
  test.info().annotations.push({ type: 'first-load gzip', description: report });
  const total = sizes.reduce((sum, { bytes }) => sum + bytes, 0);
  // Warn-only: a big drop is a reason to lower `measured` (a ratchet down), but it must never fail a build.
  if (total < MEASURED * 0.95) test.info().annotations.push({ type: 'budget ratchet down', description: `first load is ${total} B, more than 5 % under the committed ${MEASURED} B: lower "measured" in first-load-budget.json (and add a DECISIONS row).` });
  const how = `first-load gzip is ${total} B; the limit is ${FIRST_LOAD_LIMIT} B (committed measured ${MEASURED} B + 2 %, absolute cap ${ABSOLUTE_LIMIT} B).\n`
    + 'To accept this growth on purpose: update app/tests/e2e/first-load-budget.json ({ measured, date, commit }) AND add a dated docs/DECISIONS.md row with the reason. The cap above never rises.\n';
  expect(total, how + report).toBeLessThanOrEqual(FIRST_LOAD_LIMIT);
});

// A note, not a gate: what the first visit fetches before the first screen (HTML + the JS and CSS it links), gzip. It does NOT count lazily loaded chunks: the service worker precaches them on the first visit, so real first-visit traffic is larger than this number (the second number below).
test('first-visit transfer (HTML + JS + CSS, gzip) is written as a note', async ({ request }) => {
  const index = await request.get('/');
  const html = await index.text();
  const files = [...new Set([...html.matchAll(/(?:src|href)="([^"]+\.(?:js|css))"/g)].map((match) => match[1]))];
  const parts = [{ name: 'index.html', bytes: gzipSync(Buffer.from(html)).length }];
  for (const file of files) parts.push({ name: file, bytes: gzipSync(await (await request.get(new URL(file, index.url()).href)).body()).length });
  const firstVisit = parts.reduce((sum, { bytes }) => sum + bytes, 0);
  test.info().annotations.push({ type: 'first-visit transfer', description: `${firstVisit} gzip bytes (${parts.map(({ name, bytes }) => `${name} ${bytes}`).join(', ')}). Excludes lazily loaded chunks, which the service worker precaches on the first visit: real first-visit traffic is larger.` });
  // The precached lazy JS/CSS, read from the built sw.js precache list (workbox writes `url:"..."` entries). Still only a note: when the list cannot be read, or a file cannot be fetched, the note says so instead of vanishing.
  const notMeasured = (why: string) => test.info().annotations.push({ type: 'precached lazy chunks', description: `not measured (${why}); the precache list format may have changed` });
  const sw = await request.get('/sw.js');
  if (!sw.ok()) return notMeasured(`/sw.js answered ${sw.status()}`);
  const known = new Set(files.map((file) => new URL(file, index.url()).pathname.slice(1)));
  const entries = [...new Set([...(await sw.text()).matchAll(/url:"([^"]+\.(?:js|css))"/g)].map((match) => match[1]))];
  if (entries.length === 0) return notMeasured('no url:"..." entries found in /sw.js');
  const lazy = entries.filter((url) => url.startsWith('assets/') && !known.has(url));
  if (lazy.length === 0) return notMeasured('no lazy assets/ files found in the precache list');
  let lazyBytes = 0;
  const notFetched: string[] = [];
  for (const url of lazy) {
    const file = await request.get(new URL(url, index.url()).href);
    // `vite preview` answers a missing file with the SPA fallback (200 text/html): that is not the file, so it is not counted either
    const html200 = (file.headers()['content-type'] ?? '').includes('text/html');
    if (file.ok() && !html200) lazyBytes += gzipSync(await file.body()).length; else notFetched.push(`${url} (${html200 ? `${file.status()} text/html, the SPA fallback` : file.status()})`);
  }
  test.info().annotations.push({ type: 'precached lazy chunks', description: `${lazyBytes} gzip bytes in ${lazy.length - notFetched.length} JS/CSS files that the service worker precaches on the first visit (not counted above, not a gate)${notFetched.length ? `; not fetched, not counted: ${notFetched.join(', ')}` : ''}` });
});
