// QA 2a/2b (production build, no server): one online visit, then an offline cold start. Every tab, every Άλλα screen, every form.
// Then records written offline (spray, harvest, job, order) survive an offline reload and a full browser close + reopen (same profile).
import { chromium, expect, test, type BrowserContext, type Page } from '@playwright/test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setup, spray, openHistory, closeHistory } from '../../wt-qa/app/tests/e2e/helpers/farm';

const BASE = 'http://127.0.0.1:4812';
const OUT = join(__dirname, '..', 'out');
const exe = process.env.PW_CHROMIUM_PATH ?? '/usr/bin/google-chrome';
const log: string[] = [];
const note = (s: string) => { log.push(s); console.log('QA:', s); };

async function launch(dir: string): Promise<{ ctx: BrowserContext; page: Page; errors: string[]; failed: string[] }> {
  const ctx = await chromium.launchPersistentContext(dir, { executablePath: exe, viewport: { width: 375, height: 667 }, hasTouch: true, locale: 'el-GR', timezoneId: 'Europe/Athens', baseURL: BASE });
  await ctx.addInitScript(() => { try { localStorage.setItem('onboarding_seen', '1'); } catch { /* */ } });
  const page = ctx.pages()[0] ?? await ctx.newPage();
  const errors: string[] = []; const failed: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('requestfailed', (r) => failed.push(`${r.url()} ${r.failure()?.errorText}`));
  page.on('dialog', (d) => { note(`dialog ${d.type()}: «${d.message()}» (accepted)`); void d.accept(); });
  page.setDefaultNavigationTimeout(20000); page.setDefaultTimeout(15000);
  return { ctx, page, errors, failed };
}

async function swReady(page: Page) {
  return page.evaluate(async () => { const r = await navigator.serviceWorker.ready; return { active: !!r.active, controlled: !!navigator.serviceWorker.controller }; });
}

const TABS = ['today', 'crops', 'parcels', 'orders', 'more'];

async function walkAll(page: Page, label: string): Promise<string[]> {
  const problems: string[] = [];
  for (const id of TABS) {
    await page.locator(`nav.tabs [data-tab="${id}"]`).click();
    await page.waitForTimeout(400);
    const h1 = await page.locator('h1').first().innerText().catch(() => '<no h1>');
    const failedLazy = await page.getByTestId('lazy-screen-failed').count();
    note(`${label} tab ${id}: h1=«${h1.replace(/\s+/g, ' ')}» lazyFailed=${failedLazy}`);
    if (failedLazy) problems.push(`${label}: tab ${id} lazy failed`);
  }
  await page.locator('nav.tabs [data-tab="more"]').click();
  const opens = await page.locator('[data-testid="more-menu"] [data-testid^="open-"]').evaluateAll((els) => els.map((e) => e.getAttribute('data-testid')!));
  note(`${label} Άλλα entries: ${opens.join(', ')}`);
  for (const o of opens.filter((x) => x !== 'open-worker-view')) {
    await page.locator('nav.tabs [data-tab="today"]').click();
    await page.locator('nav.tabs [data-tab="more"]').click();
    const btn = page.getByTestId(o).first();
    if (!(await btn.isVisible())) { note(`${label} ${o}: not visible`); continue; }
    await btn.click();
    await page.waitForTimeout(600);
    const failedLazy = await page.getByTestId('lazy-screen-failed').count();
    const loading = await page.getByTestId('lazy-screen-loading').count();
    const h = await page.locator('main h1, main h2').first().innerText().catch(() => '<none>');
    note(`${label} ${o}: heading=«${h.replace(/\s+/g, ' ')}» lazyFailed=${failedLazy} stillLoading=${loading}`);
    if (failedLazy || loading) problems.push(`${label}: ${o} failed=${failedLazy} loading=${loading}`);
  }
  await page.locator('nav.tabs [data-tab="today"]').click();
  return problems;
}

test('2a: one online visit, then offline cold start; every tab, every Άλλα screen, every form (empty real farm, then Demo)', async () => {
  const dir = mkdtempSync('/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/qa/prof-2a-');
  let { ctx, page, errors, failed } = await launch(dir);
  await page.goto('/');
  await expect(page.locator('nav.tabs button')).toHaveCount(5);
  note(`online first visit: ${JSON.stringify(await swReady(page))}`);
  await page.waitForLoadState('networkidle');
  const caches = await page.evaluate(async () => { const out: Record<string, number> = {}; for (const k of await caches.keys()) out[k] = (await (await caches.open(k)).keys()).length; return out; });
  note(`cache storage after first visit: ${JSON.stringify(caches)}`);
  const persisted = await page.evaluate(async () => ({ persisted: await navigator.storage.persisted(), est: await navigator.storage.estimate() }));
  note(`storage after first visit (Chromium): ${JSON.stringify(persisted)}`);
  await ctx.close();

  // cold start with NO network: a fresh browser process on the same profile
  ({ ctx, page, errors, failed } = await launch(dir));
  await ctx.setOffline(true);
  const t0 = Date.now();
  await page.goto('/').catch((e) => note(`offline goto threw: ${String(e)}`));
  await page.locator('nav.tabs button').first().waitFor({ timeout: 15000 }).catch(() => undefined);
  const shell = await page.locator('nav.tabs button').count();
  note(`offline cold start: tabs=${shell} in ${Date.now() - t0} ms; chip=«${await page.getByTestId('sync-chip').innerText().catch(() => '<none>')}»`);
  expect(shell).toBe(5);
  const problems = await walkAll(page, 'offline-empty');

  // the forms reachable on an empty real farm
  const forms: Array<[string, () => Promise<void>]> = [
    ['parcel form', async () => { await page.locator('nav.tabs [data-tab="parcels"]').click(); await page.getByTestId('empty-state').locator('button').first().click(); await expect(page.getByTestId('parcel-save')).toBeVisible(); }],
    ['planting form', async () => { await page.locator('nav.tabs [data-tab="crops"]').click(); await page.getByTestId('empty-state').locator('button').first().click(); }],
    ['product form', async () => { await page.locator('nav.tabs [data-tab="more"]').click(); await page.getByTestId('open-stock').click(); await page.getByTestId('empty-state').locator('button').first().click(); await expect(page.getByTestId('product-save')).toBeVisible(); }],
  ];
  for (const [name, open] of forms) {
    try {
      await open();
      await page.waitForTimeout(500);
      const lazyFailed = await page.getByTestId('lazy-screen-failed').count();
      note(`offline-empty ${name}: opened (lazyFailed=${lazyFailed}) heading=«${(await page.locator('main h1, main h2, [role=dialog] h2').first().innerText().catch(() => '?')).replace(/\s+/g, ' ')}»`);
      if (lazyFailed) problems.push(`offline-empty ${name}: lazy failed`);
    } catch (e) { note(`offline-empty ${name}: COULD NOT OPEN: ${String(e).split('\n')[0]}`); problems.push(`offline-empty ${name}`); }
    await page.keyboard.press('Escape').catch(() => undefined);
    await page.goto('/').catch(() => undefined);
  }
  note(`offline-empty console errors: ${JSON.stringify(errors.slice(0, 10))}`);
  note(`offline-empty failed requests: ${JSON.stringify(failed.slice(0, 15))}`);

  // the Demo farm, loaded WHILE OFFLINE (the demo data is a lazily imported chunk)
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-settings').click();
  await page.getByRole('button', { name: 'Φόρτωση επίδειξης' }).click();
  const loaded = await page.getByText('Η επίδειξη φορτώθηκε').first().waitFor({ timeout: 15000 }).then(() => true, () => false);
  note(`offline: load Demo farm while offline → loaded=${loaded}`);
  problems.push(...await walkAll(page, 'offline-demo'));
  const demoForms: Array<[string, string]> = [['spray form', 'spray-open'], ['harvest form', 'harvest-open'], ['job form', 'job-open'], ['quick add', 'quick-open'], ['history', 'history-open'], ['weather', 'weather-open']];
  for (const [name, id] of demoForms) {
    await page.locator('nav.tabs [data-tab="today"]').click();
    const b = page.getByTestId(id).first();
    if (!(await b.isVisible().catch(() => false))) { note(`offline-demo ${name}: button ${id} not visible on Σήμερα`); continue; }
    await b.click(); await page.waitForTimeout(600);
    const lazyFailed = await page.getByTestId('lazy-screen-failed').count();
    note(`offline-demo ${name}: opened lazyFailed=${lazyFailed} heading=«${(await page.locator('[role=dialog] h2, main h2, main h1').first().innerText().catch(() => '?')).replace(/\s+/g, ' ')}»`);
    if (lazyFailed) problems.push(`offline-demo ${name}`);
    await page.getByRole('button', { name: /Ακύρωση|Επιστροφή|Κλείσιμο/ }).first().click().catch(() => page.keyboard.press('Escape'));
  }
  await page.reload();
  await page.locator('nav.tabs button').first().waitFor();
  note(`offline-demo after offline reload: demo banner visible=${await page.getByTestId('demo-banner').isVisible().catch(() => false)} empty-state=${await page.getByTestId('empty-state').isVisible().catch(() => false)}`);
  note(`offline-demo console errors: ${JSON.stringify(errors.slice(0, 10))}`);
  await page.screenshot({ path: join(OUT, '2a-offline-demo-today.png') });
  await ctx.close();
  note(`2a problems: ${JSON.stringify(problems)}`);
  writeFileSync(join(OUT, '2a.log'), log.join('\n'));
  expect(problems).toEqual([]);
});

test('2b: records written offline (real farm, production build) survive an offline reload and a browser close + reopen', async () => {
  const dir = mkdtempSync('/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/qa/prof-2b-');
  let { ctx, page, errors } = await launch(dir);
  await page.goto('/');
  await swReady(page);
  await setup(page, true);          // parcel, planting, product (signed label), lot, worker «Γιώργος» — written ONLINE
  await page.waitForLoadState('networkidle');
  await ctx.setOffline(true);
  await page.goto('/');
  // spray offline
  await closeHistory(page);
  await spray(page);
  await page.getByTestId('spray-save').click();
  const sprayWhere = await page.getByTestId('spray-saved-where').innerText().catch(() => '<none>');
  note(`2b spray saved offline: saved-where=«${sprayWhere}»`);
  // a job (owner plans one) then done
  await closeHistory(page);
  await page.getByTestId('job-open').click();
  await page.waitForTimeout(500);
  await page.screenshot({ path: join(OUT, '2b-job-form.png') });
  const jobForm = (await page.locator('main').innerText()).slice(0, 500).replace(/\s+/g, ' ');
  note(`2b job form text: ${jobForm}`);
  await page.goto('/');
  // harvest is blocked by the signed 7-day PHI on this planting: show the gate offline
  await closeHistory(page);
  await page.getByTestId('harvest-open').click();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByTestId('harvest-crates').fill('2');
  note(`2b harvest offline after spray: blocked=«${await page.getByTestId('harvest-blocked').innerText().catch(() => '<none>')}»`);
  await page.goto('/');
  const before = await page.evaluate(() => new Promise<Record<string, number>>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const db = r.result; const out: Record<string, number> = {}; const names = ['job_spray', 'job_harvest', 'jobs', 'stock_movements', 'outbox']; const tx = db.transaction(names, 'readonly'); for (const n of names) { const q = tx.objectStore(n).count(); q.onsuccess = () => { out[n] = q.result; }; } tx.oncomplete = () => { db.close(); done(out); }; }; }));
  note(`2b counts after offline writes: ${JSON.stringify(before)}`);
  await page.reload();
  await openHistory(page);
  const sprays1 = await page.getByTestId('spray').count();
  note(`2b after offline reload: sprays in history=${sprays1}`);
  await ctx.close();
  ({ ctx, page, errors } = await launch(dir));
  await ctx.setOffline(true);
  await page.goto('/');
  await openHistory(page);
  const sprays2 = await page.getByTestId('spray').count();
  const after = await page.evaluate(() => new Promise<Record<string, number>>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const db = r.result; const out: Record<string, number> = {}; const names = ['job_spray', 'job_harvest', 'jobs', 'stock_movements', 'outbox']; const tx = db.transaction(names, 'readonly'); for (const n of names) { const q = tx.objectStore(n).count(); q.onsuccess = () => { out[n] = q.result; }; } tx.oncomplete = () => { db.close(); done(out); }; }; }));
  note(`2b after browser close + offline reopen: sprays in history=${sprays2}; counts=${JSON.stringify(after)}`);
  note(`2b console errors: ${JSON.stringify(errors.slice(0, 10))}`);
  await page.screenshot({ path: join(OUT, '2b-reopened-history.png') });
  await ctx.close();
  writeFileSync(join(OUT, '2b.log'), log.join('\n'));
  expect(sprays1).toBe(1);
  expect(sprays2).toBe(1);
  expect(after).toEqual(before);
});
