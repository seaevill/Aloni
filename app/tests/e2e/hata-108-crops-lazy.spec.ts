import { expect, test } from '@playwright/test';
import { createServer, type Server } from 'node:http';
import { cpSync, existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, statSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join, normalize } from 'node:path';
import { iphone } from './helpers/iphone';

// hata-108 (first-load margin): the Crops tab screen («Φυτά») (Crops, its detail, calendar, pace and guide) is a lazy chunk: the first load had ≈1.5 kB left of its budget. The 22 Nov rule holds:
// the chunk is imported right after the first screen (warm-up), is in the service worker's precache, opens with no signal in the first session AND after a reload under the worker, and a chunk that cannot be
// fetched shows the app's retry button instead of a blank screen. The budget (first-load-budget.spec.ts) is untouched.
const DIST = join(process.cwd(), 'dist');
const TYPES: Record<string, string> = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webmanifest': 'application/manifest+json' };
const CROPS_CHUNK = /\/assets\/Crops[^/]*\.js/;
test.use({ viewport: { width: 375, height: 812 } });

test.describe('the build', () => {
  test.skip(!existsSync(join(DIST, 'sw.js')), 'needs the production build (npm run build)');
  const chunkWith = (needle: string): string[] => readdirSync(join(DIST, 'assets')).filter((f) => f.endsWith('.js') && readFileSync(join(DIST, 'assets', f), 'utf8').includes(needle));

  test('the tab screen is a chunk of its own: not among the scripts index.html loads, and listed in the worker precache', () => {
    const html = readFileSync(join(DIST, 'index.html'), 'utf8');
    const firstLoad = new Set([...html.matchAll(/(?:src|href)="\/assets\/([^"]+\.js)"/g)].map((m) => m[1]!));
    const holders = chunkWith('row crop-open crop-tile');      // the crop list row (the string survives minification)
    expect(holders.length, 'the file that holds the crop list rows').toBeGreaterThan(0);
    for (const file of new Set(holders)) {
      expect(firstLoad.has(file), `${file} must not be a first-load script`).toBe(false);
      expect(readFileSync(join(DIST, 'sw.js'), 'utf8'), `${file} must be in the precache`).toContain(`assets/${file}`);
    }
  });
});

test.describe('first session, no signal (the worker does not control the page yet)', () => {
  test.use({ serviceWorkers: 'block' });
  test('after the first screen the Crops chunk was fetched: the tab opens offline', async ({ page, context }) => {
    const errors = await iphone(page);
    await page.waitForLoadState('networkidle');      // the warm-up imports have finished while online
    await context.setOffline(true);
    await page.locator('nav.tabs [data-tab="crops"]').click();
    await expect(page.getByTestId('season-calendar-open')).toBeVisible();
    await expect(page.getByTestId('lazy-screen-failed')).toHaveCount(0);
    await expect(page.getByTestId('lazy-screen-loading')).toHaveCount(0);
    await context.setOffline(false);
    expect(errors).toEqual([]);
  });

  test('a chunk that cannot be fetched shows the retry button (never a blank screen); the tab bar stays; Retry opens it', async ({ page }) => {
    await page.route(CROPS_CHUNK, (route) => route.abort('failed'));      // blocked from the first request: the warm-up fails too
    await iphone(page);
    await page.locator('nav.tabs [data-tab="crops"]').click();
    await expect(page.getByTestId('lazy-screen-failed')).toBeVisible();
    await expect(page.locator('nav.tabs')).toBeVisible();
    await page.unroute(CROPS_CHUNK);
    await page.getByTestId('lazy-screen-failed').getByRole('button').click();
    await expect(page.getByTestId('season-calendar-open')).toBeVisible();
    await expect(page.getByTestId('lazy-screen-failed')).toHaveCount(0);
  });
});

test('under the real service worker: after the install the phone reloads with no signal and the Crops tab opens from the precache', async ({ page, context }) => {
  test.skip(!existsSync(join(DIST, 'sw.js')), 'needs the production build (npm run build)');
  test.setTimeout(120_000);
  const root = mkdtempSync(join(tmpdir(), 'aloni-h108-'));
  cpSync(DIST, root, { recursive: true });
  const server: Server = createServer((req, res) => {
    const path = normalize(decodeURIComponent((req.url ?? '/').split('?')[0]!)).replace(/^(\.\.[/\\])+/, '');
    let file = join(root, path === '/' ? 'index.html' : path);
    if (!existsSync(file) || statSync(file).isDirectory()) file = join(root, 'index.html');
    res.writeHead(200, { 'content-type': TYPES[extname(file)] ?? 'application/octet-stream', 'cache-control': 'no-cache' });
    res.end(readFileSync(file));
  });
  await new Promise<void>((ok) => server.listen(0, ok));
  const port = (server.address() as { port: number }).port;
  try {
    await page.addInitScript(() => localStorage.setItem('onboarding_seen', '1'));
    await page.goto(`http://localhost:${port}/`);
    await page.evaluate(() => navigator.serviceWorker.ready);
    await page.reload();
    await expect.poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null), { timeout: 30_000 }).toBe(true);
    await expect.poll(async () => (await page.evaluate(async () => { const keys = await caches.keys(); const out: string[] = []; for (const k of keys) for (const r of await (await caches.open(k)).keys()) out.push(r.url); return out; })).some((u) => /\/assets\/Crops[^/]*\.js/.test(u)), { timeout: 30_000 }).toBe(true);   // the precache holds the chunk
    await context.setOffline(true);
    await page.reload();
    await page.locator('nav.tabs [data-tab="crops"]').click();
    await expect(page.getByTestId('season-calendar-open')).toBeVisible();
    await expect(page.getByTestId('lazy-screen-failed')).toHaveCount(0);
    await context.setOffline(false);
  } finally {
    server.close(); rmSync(root, { recursive: true, force: true });
  }
});
