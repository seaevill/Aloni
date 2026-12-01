// QA 2b/2c/2f against the e2e build (sync ON) and a MOCK backend: records written offline, reload, browser close + reopen, back online (500, then ok),
// ops sent once and in order, marks. Demo/real isolation. Service worker ON (port 4813).
import { chromium, expect, test, type BrowserContext, type Page } from '@playwright/test';
import { mkdtempSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { setup, spray, openHistory, closeHistory } from '../../wt-qa/app/tests/e2e/helpers/farm';
import { Server, mockFor, idbAll, seedOwnerSettings, type Op } from './qa-mock';

const BASE = 'http://127.0.0.1:4813';
const OUT = join(__dirname, '..', 'out');
const PROF = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/qa/prof-live-';
const exe = process.env.PW_CHROMIUM_PATH ?? '/usr/bin/google-chrome';
const log: string[] = [];
const note = (s: string) => { log.push(s); console.log('QA:', s); };
const DEMO = '2843e10d-bdc6-5886-a109-84501d373de2';

export async function launch(dir: string, srv: Server, who = 'A') {
  const ctx = await chromium.launchPersistentContext(dir, { executablePath: exe, viewport: { width: 375, height: 812 }, hasTouch: true, locale: 'el-GR', timezoneId: 'Europe/Athens', baseURL: BASE });
  await ctx.addInitScript(() => { try { localStorage.setItem('onboarding_seen', '1'); } catch { /* */ } });
  await mockFor(ctx, srv, who);
  const page = ctx.pages()[0] ?? await ctx.newPage();
  const errors: string[] = [];
  page.on('console', (m) => { if (m.type() === 'error') errors.push(m.text()); });
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('dialog', (d) => { note(`${who} dialog: «${d.message()}»`); void d.accept(); });
  page.setDefaultTimeout(20000);
  return { ctx, page, errors };
}

export async function signInAndGoLive(page: Page) {
  await page.locator('nav.tabs [data-tab="more"]').click();
  await page.getByTestId('open-settings').click();
  await page.getByTestId('sign-in').locator('input').first().fill('bora@example.org'); await page.getByTestId('signin-send').click();
  await page.getByTestId('sign-in').locator('input').nth(1).fill('123456'); await page.getByTestId('signin-verify').click();
  await expect(page.getByTestId('signed-in')).toBeVisible();
  await page.getByTestId('golive-start').click();
  await expect(page.getByTestId('golive-on')).toBeVisible({ timeout: 30000 });
}

const chip = (page: Page) => page.getByTestId('sync-chip').innerText().then((s) => s.replace(/\s+/g, ' '), () => '<no chip>');
const pending = async (page: Page) => (await idbAll(page, 'outbox')).filter((o) => o.status === 'pending');

async function goOffline(ctx: BrowserContext, page: Page) { await ctx.setOffline(true); await page.evaluate(() => window.dispatchEvent(new Event('offline'))).catch(() => undefined); }
async function goOnline(ctx: BrowserContext, page: Page) { await ctx.setOffline(false); await page.evaluate(() => window.dispatchEvent(new Event('online'))).catch(() => undefined); }

test('L1: offline records (harvest, job, order, spray) → reload → close/reopen → online with a 500 → retry → sent once, in order, marked sent', async () => {
  const srv = new Server();
  const dir = mkdtempSync(PROF);
  let { ctx, page, errors } = await launch(dir, srv);
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await setup(page, true);
  await seedOwnerSettings(page);
  await page.goto('/');
  await signInAndGoLive(page);
  await expect.poll(async () => (await pending(page)).length, { timeout: 30000 }).toBe(0);
  const farm = String(srv.all('parcels')[0]?.farm_id);
  note(`L1 live: farm ${farm.slice(0, 8)}…, server rows after go-live: ${srv.rows.size}, apply_ops calls: ${srv.calls.length}`);
  await page.locator('nav.tabs [data-tab="today"]').click();
  note(`L1 chip online after go-live: «${await chip(page)}»`);

  // ---- offline: the four daily records
  await goOffline(ctx, page);
  await closeHistory(page);
  // harvest (the planting was never sprayed: allowed)
  await page.getByTestId('harvest-open').click();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  for (let i = 0; i < 3; i += 1) await page.getByTestId('harvest-more').click();
  await page.getByTestId('harvest-cutby-option').first().click();
  if (await page.getByTestId('harvest-dest-store').isVisible().catch(() => false)) await page.getByTestId('harvest-dest-store').click();
  await page.getByTestId('harvest-save').click();
  await expect(page.getByTestId('harvest-saved')).toBeVisible();
  note(`L1 offline harvest: saved-where=«${await page.getByTestId('harvest-saved-where').innerText().catch(() => '<none>')}» chip=«${await chip(page)}»`);
  // job (owner assigns a spray to Γιώργος)
  await closeHistory(page);
  await page.getByTestId('job-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click();
  await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByTestId('job-dose-same').click();
  await page.getByRole('button', { name: 'Γιώργος' }).click();
  await page.getByTestId('job-save').click();
  await expect(page.getByTestId('job-saved')).toBeVisible();
  note(`L1 offline job: saved-where=«${await page.getByTestId('job-saved-where').innerText().catch(() => '<none>')}»`);
  // order (customer + order: the server tables of 0037)
  await page.locator('nav.tabs [data-tab="orders"]').click();
  await page.getByTestId('open-customers').click();
  await page.getByTestId('customer-add').click();
  await page.getByTestId('customer-name').fill('Πελάτης Δοκιμής');
  await page.getByTestId('customer-save').click();
  await page.getByTestId('customer').filter({ hasText: 'Πελάτης Δοκιμής' }).click();
  await page.getByTestId('order-crop-spinach').click();
  await page.getByTestId('order-crates').fill('7');
  await page.getByTestId('order-save').click();
  await expect(page.getByTestId('order-saved')).toBeVisible();
  note(`L1 offline order: «${(await page.getByTestId('order-saved').innerText()).replace(/\s+/g, ' ')}»; page says «${(await page.locator('main').innerText()).match(/Αποθηκεύ[^\n]*/)?.[0] ?? '-'}»`);
  // spray (owner records a spray = a job done by the owner)
  await page.locator('nav.tabs [data-tab="today"]').click();
  await closeHistory(page);
  await spray(page);
  await page.getByTestId('spray-save').click();
  note(`L1 offline spray: saved-where=«${await page.getByTestId('spray-saved-where').innerText().catch(() => '<none>')}» chip=«${await chip(page)}»`);
  await page.screenshot({ path: join(OUT, 'L1-offline-after-records.png') });

  const queued = await pending(page);
  note(`L1 pending after offline records: ${queued.length} → ${JSON.stringify(queued.map((o) => `${o.seq}:${o.table}`))}`);
  expect(srv.calls.filter((c) => c.at > 0).length).toBeGreaterThan(0);
  const callsBefore = srv.calls.length;

  // ---- reload while offline
  await page.reload();
  await page.locator('nav.tabs button').first().waitFor();
  await openHistory(page);
  const h1 = { spray: await page.getByTestId('spray').count(), harvest: await page.getByTestId('harvest').count() };
  note(`L1 after OFFLINE reload: history spray=${h1.spray} harvest=${h1.harvest} pending=${(await pending(page)).length} chip=«${await chip(page)}»`);
  await closeHistory(page);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  note(`L1 parcels list marks offline: phone=${await page.getByTestId('mark-phone').count()} sent=${await page.getByTestId('mark-sent').count()}`);

  // ---- close the browser, reopen with the same profile, still offline
  await ctx.close();
  ({ ctx, page, errors } = await launch(dir, srv));
  await ctx.setOffline(true);
  await page.goto('/');
  await page.locator('nav.tabs button').first().waitFor();
  await openHistory(page);
  const h2 = { spray: await page.getByTestId('spray').count(), harvest: await page.getByTestId('harvest').count(), pending: (await pending(page)).length };
  note(`L1 after browser close + OFFLINE reopen: ${JSON.stringify(h2)} chip=«${await chip(page)}»`);
  await closeHistory(page);
  expect(srv.calls.length).toBe(callsBefore);   // nothing could be sent while offline

  // ---- back online, the server fails with 500
  srv.mode = '500';
  await goOnline(ctx, page);
  await expect.poll(() => srv.calls.length, { timeout: 30000 }).toBeGreaterThan(callsBefore);
  await page.waitForTimeout(1500);
  note(`L1 online + 500: apply_ops calls=${srv.calls.length - callsBefore}, pending=${(await pending(page)).length}, chip=«${await chip(page)}»`);
  await page.screenshot({ path: join(OUT, 'L1-after-500.png') });

  // ---- the server works again; next round (the runner retries every minute, on «online» and on visibility)
  srv.mode = 'ok';
  const t0 = Date.now();
  await expect.poll(async () => (await pending(page)).length, { timeout: 90000, intervals: [1000] }).toBe(0);
  note(`L1 retry after 500 drained the queue in ${Math.round((Date.now() - t0) / 1000)} s without any user action`);
  await page.waitForTimeout(1500);
  note(`L1 chip after drain: «${await chip(page)}»`);

  // ---- once each, in order
  const after = srv.calls.slice(callsBefore);
  const sentOk = after.filter((c) => c.outcome === 'ok').flatMap((c) => c.ops);
  const ids = sentOk.map((o) => o.op_id);
  const dupIds = ids.filter((x, i) => ids.indexOf(x) !== i);
  const queuedIds = queued.map((o) => String(o.op_id));
  note(`L1 ops answered after the 500: ${ids.length}; duplicates in successful calls: ${dupIds.length}; queued offline: ${queuedIds.length}; all queued were sent: ${queuedIds.every((x) => ids.includes(x))}`);
  const failedOps = after.filter((c) => c.outcome === '500').flatMap((c) => c.ops.map((o) => o.op_id));
  note(`L1 ops in the 500 call(s): ${failedOps.length}; the retry sent the SAME op_ids: ${failedOps.every((x) => ids.includes(x))}`);
  const outbox = await idbAll(page, 'outbox');
  const seqOf = new Map(outbox.map((o) => [String(o.op_id), Number(o.seq)]));
  const seqs = sentOk.map((o) => seqOf.get(o.op_id) ?? -1);
  const ordered = seqs.every((s, i) => i === 0 || s >= seqs[i - 1]!);
  note(`L1 send order by phone counter: ${JSON.stringify(sentOk.map((o) => `${seqOf.get(o.op_id)}:${o.table}`))} → non-decreasing=${ordered}`);
  // marks
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  note(`L1 parcels marks after drain: phone=${await page.getByTestId('mark-phone').count()} sent=${await page.getByTestId('mark-sent').count()}`);
  await page.locator('nav.tabs [data-tab="today"]').click();
  await openHistory(page);
  await page.screenshot({ path: join(OUT, 'L1-history-after-drain.png'), fullPage: true });
  note(`L1 history marks after drain: phone=${await page.getByTestId('mark-phone').count()} sent=${await page.getByTestId('mark-sent').count()} rejected=${await page.getByTestId('mark-rejected').count()}`);
  note(`L1 server: job_spray=${srv.all('job_spray').length} job_harvest=${srv.all('job_harvest').length} jobs=${srv.all('jobs').length} customer_orders=${srv.all('customer_orders').length}`);
  note(`L1 console errors: ${JSON.stringify(errors.slice(0, 8))}`);
  await ctx.close();
  writeFileSync(join(OUT, 'L1.log'), log.join('\n'));
  expect(dupIds).toEqual([]);
  expect(ordered).toBe(true);
});

test('L2: a request that hangs (hata-10) and a lost answer after the server applied: what the farmer sees, how long, is anything sent twice', async () => {
  test.setTimeout(300_000);
  const srv = new Server();
  const dir = mkdtempSync(PROF);
  const { ctx, page } = await launch(dir, srv);
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('input.input').nth(0).fill('Χωράφι Α'); await page.locator('input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForLoadState('networkidle');
  await seedOwnerSettings(page);
  await page.goto('/').catch(async (e) => { note(`goto aborted once: ${String(e).split('\n')[0]}`); await page.waitForTimeout(1000); await page.goto('/'); });
  await signInAndGoLive(page);
  await expect.poll(async () => (await pending(page)).length, { timeout: 30000 }).toBe(0);

  // (a) the server never answers
  srv.mode = 'hang';
  const c0 = srv.calls.length;
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('parcel-add').click();
  await page.locator('input.input').nth(0).fill('Χωράφι Β'); await page.locator('input.input').nth(1).fill('0,3');
  const tSave = Date.now();
  await page.getByTestId('parcel-save').click();
  await expect.poll(() => srv.calls.length, { timeout: 20000 }).toBeGreaterThan(c0);
  const samples: string[] = [];
  for (const s of [2, 15, 29]) { await page.waitForTimeout(Math.max(0, tSave + s * 1000 - Date.now())); samples.push(`${s}s «${await chip(page)}»`); }
  await expect.poll(() => chip(page), { timeout: 20000 }).toContain('Δεν στάλθηκε');
  note(`L2a hang: chip over time: ${samples.join(' | ')}; error shown after ${Math.round((Date.now() - tSave) / 1000)} s: «${await chip(page)}»`);
  srv.mode = 'ok';
  const t1 = Date.now();
  await expect.poll(async () => (await pending(page)).length, { timeout: 90000, intervals: [1000] }).toBe(0);
  note(`L2a after the hang the next round sent it ${Math.round((Date.now() - t1) / 1000)} s later; chip=«${await chip(page)}»`);

  // (b) applied on the server, but the answer is lost (captive portal, dropped link): the same op must go again, with the same op_id, and count once
  srv.mode = 'apply-then-hang';
  const c1 = srv.calls.length;
  await page.getByTestId('parcel-add').click();
  await page.locator('input.input').nth(0).fill('Χωράφι Γ'); await page.locator('input.input').nth(1).fill('0,2');
  await page.getByTestId('parcel-save').click();
  await expect.poll(() => srv.calls.length, { timeout: 20000 }).toBeGreaterThan(c1);
  const lostIds = srv.calls[c1]!.ops.map((o) => o.op_id);
  srv.mode = 'ok';
  await expect.poll(async () => (await pending(page)).length, { timeout: 120000, intervals: [1000] }).toBe(0);
  const resent = srv.calls.slice(c1 + 1).flatMap((c) => c.ops).filter((o) => lostIds.includes(o.op_id)).length;
  note(`L2b lost answer: ops in the lost call=${lostIds.length}; re-sent later with the same op_id=${resent}; server answered «duplicate» (counted once): applied list has ${srv.applied.filter((x) => lostIds.includes(x)).length} entr(y/ies) for them; parcels on server=${srv.all('parcels').length}`);
  for (const r of srv.hung) await r.abort().catch(() => undefined);
  await ctx.close();
  writeFileSync(join(OUT, 'L2.log'), log.join('\n'));
});

test('L3: double tap on «save» in the daily forms (hata-12): how many records and queued ops', async () => {
  const srv = new Server();
  const dir = mkdtempSync(PROF);
  const { ctx, page } = await launch(dir, srv);
  await page.goto('/');
  await setup(page, true);
  await seedOwnerSettings(page);
  await page.goto('/');
  await signInAndGoLive(page);
  await expect.poll(async () => (await pending(page)).length, { timeout: 30000 }).toBe(0);
  await goOffline(ctx, page);
  const count = async (t: string) => (await idbAll(page, t)).length;
  const res: Record<string, string> = {};
  await page.locator('nav.tabs [data-tab="today"]').click(); await closeHistory(page);
  // harvest
  let b = await count('job_harvest');
  await page.getByTestId('harvest-open').click();
  await page.getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι' }).first().click();
  await page.getByTestId('harvest-more').click();
  await page.getByTestId('harvest-cutby-option').first().click();
  if (await page.getByTestId('harvest-dest-store').isVisible().catch(() => false)) await page.getByTestId('harvest-dest-store').click();
  await page.getByTestId('harvest-save').dblclick();
  await page.waitForTimeout(1500);
  res.harvest = `${await count('job_harvest') - b}`;
  // job
  b = await count('jobs'); await closeHistory(page);
  await page.getByTestId('job-open').click();
  await page.getByRole('button', { name: 'Σπανάκι · Κάτω Κάμπος' }).click(); await page.getByRole('button', { name: 'Kocide 2000' }).click();
  await page.getByTestId('job-dose-same').click(); await page.getByRole('button', { name: 'Γιώργος' }).click();
  await page.getByTestId('job-save').dblclick();
  await page.waitForTimeout(1500);
  res.job = `${await count('jobs') - b}`;
  // order
  await page.locator('nav.tabs [data-tab="orders"]').click(); await page.getByTestId('open-customers').click();
  b = await count('customers');
  await page.getByTestId('customer-add').click(); await page.getByTestId('customer-name').fill('Διπλό Πάτημα');
  await page.getByTestId('customer-save').dblclick(); await page.waitForTimeout(1500);
  res.customer = `${await count('customers') - b}`;
  b = await count('customer_orders');
  await page.getByTestId('customer').filter({ hasText: 'Διπλό Πάτημα' }).first().click();
  await page.getByTestId('order-crop-spinach').click(); await page.getByTestId('order-crates').fill('4');
  await page.getByTestId('order-save').dblclick(); await page.waitForTimeout(1500);
  res.order = `${await count('customer_orders') - b}`;
  // spray
  await page.locator('nav.tabs [data-tab="today"]').click(); await closeHistory(page);
  b = await count('job_spray');
  await spray(page);
  await page.getByTestId('spray-save').dblclick(); await page.waitForTimeout(1500);
  res.spray = `${await count('job_spray') - b}`;
  // parcel
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  b = await count('parcels');
  await page.getByTestId('parcel-add').click();
  await page.locator('input.input').nth(0).fill('Διπλό'); await page.locator('input.input').nth(1).fill('0,1');
  await page.getByTestId('parcel-save').dblclick(); await page.waitForTimeout(1500);
  res.parcel = `${await count('parcels') - b}`;
  note(`L3 records written by ONE double tap: ${JSON.stringify(res)}`);
  await ctx.close();
  writeFileSync(join(OUT, 'L3.log'), log.join('\n'));
  for (const v of Object.values(res)) expect(v).toBe('1');
});

test('L4 (2f): the Demo farm never reaches the real farm\'s queue or the server — signed in, sync on, offline and online', async () => {
  const srv = new Server();
  const dir = mkdtempSync(PROF);
  const { ctx, page } = await launch(dir, srv);
  await page.goto('/');
  await page.locator('nav.tabs [data-tab="parcels"]').click();
  await page.getByTestId('empty-state').locator('button').click();
  await page.locator('input.input').nth(0).fill('Πραγματικό'); await page.locator('input.input').nth(1).fill('0,5');
  await page.getByTestId('parcel-save').click();
  await expect(page.getByTestId('parcel-save')).toBeHidden();
  await page.evaluate(() => navigator.serviceWorker.ready); await page.waitForLoadState('networkidle');
  await seedOwnerSettings(page);
  await page.goto('/').catch(async (e) => { note(`goto aborted once: ${String(e).split('\n')[0]}`); await page.waitForTimeout(1000); await page.goto('/'); });
  await signInAndGoLive(page);
  // load the Demo, go offline, write in the Demo: spray, harvest, order, parcel, settings
  await page.locator('nav.tabs [data-tab="more"]').click(); await page.getByTestId('open-settings').click();
  await page.getByRole('button', { name: 'Φόρτωση επίδειξης' }).click();
  await page.getByText('Η επίδειξη φορτώθηκε').first().waitFor();
  await goOffline(ctx, page);
  await page.locator('nav.tabs [data-tab="today"]').click(); await closeHistory(page);
  const tried: string[] = [];
  try { await page.getByTestId('harvest-open').click(); await page.getByTestId('harvest-chip').first().click(); await page.getByTestId('harvest-more').click(); await page.getByTestId('harvest-cutby-option').first().click().catch(() => undefined); if (await page.getByTestId('harvest-dest-store').isVisible().catch(() => false)) await page.getByTestId('harvest-dest-store').click(); await page.getByTestId('harvest-save').click(); tried.push(`harvest:${await page.getByTestId('harvest-saved').isVisible().catch(() => false)}`); } catch (e) { tried.push(`harvest:ERR ${String(e).split('\n')[0]}`); await page.goto('/'); }
  try { await page.getByTestId('customer').filter({ hasText: 'Demo πελάτης' }).first().click(); await page.getByTestId('order-crates').waitFor(); await page.locator('[data-testid^="order-crop-"]').first().click(); await page.getByTestId('order-crates').fill('3'); await page.getByTestId('order-save').click(); tried.push(`order:${await page.getByTestId('order-saved').isVisible().catch(() => false)}`); } catch (e) { tried.push(`order:ERR ${String(e).split('\n')[0]}`); }
  // the Demo's worker view: «Έγινε» on a demo job (the demo's old sprays keep the buttons closed: cleared as worker-view.spec does)
  try {
    await page.evaluate(() => new Promise<void>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction(['job_spray'], 'readwrite'); tx.objectStore('job_spray').clear(); tx.oncomplete = () => { r.result.close(); done(); }; }; }));
    await page.goto('/'); await page.locator('nav.tabs [data-tab="more"]').click(); await page.getByTestId('open-worker-view').click();
    const job = page.getByTestId('worker-job').first(); await job.getByTestId('job-done').click();
    const now = new Date(Date.now() - 3600000).toLocaleString('sv-SE', { timeZone: 'Europe/Athens' }).slice(0, 16).replace(' ', 'T');
    await page.getByTestId('worker-start').fill(now); await page.getByTestId('job-confirm').click();
    await page.waitForTimeout(12000);   // the 10-second hold passes: the record is written
    tried.push(`worker-done:${(await idbAll(page, 'job_spray')).filter((r) => r.farm_id === DEMO).length} demo spray row(s)`);
  } catch (e) { tried.push(`worker:ERR ${String(e).split('\n')[0]}`); }
  const demoRows = { customers: (await idbAll(page, 'customers')).filter((r) => r.farm_id === DEMO).length, customer_orders: (await idbAll(page, 'customer_orders')).filter((r) => r.farm_id === DEMO).length, job_harvest: (await idbAll(page, 'job_harvest')).filter((r) => r.farm_id === DEMO).length };
  tried.push(`demo rows on phone: ${JSON.stringify(demoRows)}`);
  await page.goto('/');
  const ob = await idbAll(page, 'outbox');
  const demoOps = ob.filter((o) => o.farm_id === DEMO || JSON.stringify(o.row ?? {}).includes(DEMO));
  note(`L4 demo writes tried offline: ${tried.join(', ')}; outbox entries=${ob.length}, of them with the Demo farm id=${demoOps.length}`);
  await goOnline(ctx, page);
  await page.waitForTimeout(8000);
  const sent = srv.calls.flatMap((c) => c.ops);
  const demoSent = sent.filter((o) => o.farm_id === DEMO || JSON.stringify(o.row).includes(DEMO));
  const serverDemo = [...srv.rows.values()].filter((r) => JSON.stringify(r.row).includes(DEMO)).length;
  note(`L4 after online: ops ever sent=${sent.length}, with the Demo farm id=${demoSent.length}; server rows mentioning the Demo id=${serverDemo}; rpc calls=${JSON.stringify(srv.rpcs.map((r) => r.name))}`);
  await ctx.close();
  writeFileSync(join(OUT, 'L4.log'), log.join('\n'));
  expect(demoOps).toEqual([]);
  expect(demoSent).toEqual([]);
});

export type { Op };

test('L5 (2d, ev-38): the same parcel edited on two owner phones while offline — is one edit silently lost?', async () => {
  test.setTimeout(300_000);
  const srv = new Server();
  const A = await launch(mkdtempSync(PROF), srv, 'A');
  await A.page.goto('/');
  await A.page.locator('nav.tabs [data-tab="parcels"]').click();
  await A.page.getByTestId('empty-state').locator('button').click();
  await A.page.locator('input.input').nth(0).fill('Χωράφι Ένα'); await A.page.locator('input.input').nth(1).fill('0,5');
  await A.page.getByTestId('parcel-save').click();
  await expect(A.page.getByTestId('parcel-save')).toBeHidden();
  await A.page.evaluate(() => navigator.serviceWorker.ready); await A.page.waitForLoadState('networkidle');
  await seedOwnerSettings(A.page);
  await A.page.goto('/');
  await signInAndGoLive(A.page);
  await expect.poll(() => srv.all('parcels').length, { timeout: 30000 }).toBe(1);
  const farm = String(srv.all('parcels')[0]!.farm_id);

  // phone B: the same owner's second phone, holding the same farm id (as a restore of A's backup would give it), signs in and pulls
  const B = await launch(mkdtempSync(PROF), srv, 'B');
  await B.page.goto('/');
  await B.page.evaluate(() => navigator.serviceWorker.ready); await B.page.waitForLoadState('networkidle');
  await B.page.evaluate((id) => new Promise<void>((done) => { const r = indexedDB.open('aloni'); r.onsuccess = () => { const tx = r.result.transaction('farms', 'readwrite'); const s = tx.objectStore('farms'); const q = s.getAll(); q.onsuccess = () => { for (const f of q.result as Array<{ id: string; is_demo: boolean }>) if (!f.is_demo) s.delete(f.id); s.put({ id, name: 'Aloni', is_demo: false }); }; tx.oncomplete = () => { r.result.close(); done(); }; }; }), farm);
  await seedOwnerSettings(B.page);
  await B.page.goto('/');
  await signInAndGoLive(B.page);
  await B.page.locator('nav.tabs [data-tab="parcels"]').click();
  await expect(B.page.getByText('Χωράφι Ένα').first()).toBeVisible({ timeout: 30000 });
  note('L5 phone B has the parcel from the server');

  const edit = async (page: Page, i: number, value: string, reason: string) => {
    await page.locator('nav.tabs [data-tab="parcels"]').click();
    await page.getByTestId('parcel-open').first().click();
    await page.getByTestId('parcel-edit').click();
    await page.locator('input.input').nth(i).fill(value);
    await page.getByTestId('parcel-save').click();
    await page.getByTestId('edit-reason').fill(reason);
    await page.getByTestId('parcel-save').click();
    await expect(page.getByTestId('parcel-detail')).toBeVisible();
  };
  await goOffline(A.ctx, A.page); await goOffline(B.ctx, B.page);
  await edit(A.page, 0, 'Χωράφι Ένα (νέο όνομα)', 'μετονομασία στο τηλέφωνο Α');
  await edit(B.page, 1, '0,7', 'μέτρηση στο τηλέφωνο Β');
  note(`L5 offline edits: A renamed, B changed the area. A pending=${(await pending(A.page)).length} B pending=${(await pending(B.page)).length}`);

  await goOnline(A.ctx, A.page);
  await expect.poll(async () => (await pending(A.page)).length, { timeout: 90000, intervals: [1000] }).toBe(0);
  note(`L5 after A synced, server parcel: ${JSON.stringify((({ name, area_strema, area }) => ({ name, area_strema, area }))(srv.all('parcels')[0] as Record<string, unknown>))}`);
  await goOnline(B.ctx, B.page);
  await expect.poll(async () => (await pending(B.page)).length, { timeout: 90000, intervals: [1000] }).toBe(0);
  const final = srv.all('parcels')[0] as Record<string, unknown>;
  note(`L5 after B synced, server parcel: name=«${final.name}» edits=${JSON.stringify((final.edits as unknown[] | undefined)?.map((e) => (e as { reason: string }).reason))}`);
  // A gets the server's version on its next round
  await goOffline(A.ctx, A.page); await goOnline(A.ctx, A.page);
  await A.page.waitForTimeout(6000);
  await A.page.locator('nav.tabs [data-tab="today"]').click();
  await A.page.locator('nav.tabs [data-tab="parcels"]').click();
  const aList = (await A.page.locator('main').innerText()).replace(/\s+/g, ' ');
  const aRow = (await idbAll(A.page, 'parcels'))[0] as Record<string, unknown>;
  note(`L5 phone A now shows: name=«${aRow.name}» edits=${JSON.stringify((aRow.edits as unknown[] | undefined)?.map((e) => (e as { reason: string }).reason))}; list text contains new name: ${aList.includes('νέο όνομα')}; chip=«${await chip(A.page)}»; rejected marks=${await A.page.getByTestId('mark-rejected').count()}`);
  await A.page.screenshot({ path: join(OUT, 'L5-phoneA-after.png') });
  await A.ctx.close(); await B.ctx.close();
  writeFileSync(join(OUT, 'L5.log'), log.join('\n'));
});
