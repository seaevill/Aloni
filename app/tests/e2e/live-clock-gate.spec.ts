import { expect, test } from '@playwright/test';
import { athensDateTime, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { SERVER_DATE, Server, mockDate, mockFor, ownerInvitesWorker, signIn } from './helpers/mock-server';

// tp-18 (Bora, 30 Nov 2026): when the server's own time contradicts the phone's clock by more than 10 minutes the worker's harvest screen says so in red
// («η ώρα του κινητού είναι λάθος»), saving is shut and nothing reaches the server; when the clock is right again the same screen saves (live-worker-flow.spec.ts proves the right-clock path end to end).
test.use({ viewport: { width: 375, height: 667 } });
test('a phone clock the server contradicts: red line, harvest shut, nothing sent; right clock: it saves', async ({ browser }) => {
  test.setTimeout(60_000);
  const srv = new Server(); mockDate.value = SERVER_DATE;
  const ownerCtx = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true });
  const workerCtx = await browser.newContext({ viewport: { width: 375, height: 667 }, hasTouch: true });
  const owner = await ownerCtx.newPage(); const worker = await workerCtx.newPage();
  await Promise.all([fixClock(owner), fixClock(worker)]);
  await mockFor(owner, srv, 'owner', 'bora@example.org'); await mockFor(worker, srv, 'worker', 'worker@example.org');
  const farmId = await ownerInvitesWorker(owner, srv);
  const george = srv.all('workers').find((w) => w.name === 'Γιώργος'); const planting = srv.all('plantings')[0];
  expect(george && planting).toBeTruthy();
  srv.put('jobs', { id: 'jobMine', farm_id: farmId, kind: 'spray', status: 'planned', worker_id: george!.id, product_id: srv.all('products')[0].id, dose_str: '0.025', dose_unit: 'ml/str', planned_for: athensDateTime(Date.parse(TEST_NOW)).slice(0, 10), created_at: TEST_NOW });
  srv.put('job_plantings', { id: 'jp-jobMine', farm_id: farmId, job_id: 'jobMine', planting_id: planting!.id, created_at: TEST_NOW });

  mockDate.value = new Date(Date.parse(TEST_NOW) + 8 * 86_400_000).toUTCString();   // the server says it is 8 days later than the phone does
  await worker.goto('/');
  await signIn(worker, 'worker@example.org');
  await expect(worker.getByTestId('worker-job')).toHaveCount(1, { timeout: 20_000 });
  await worker.getByTestId('worker-tab-harvest').click();
  await expect(worker.getByTestId('harvest-clock-wrong')).toBeVisible();
  await expect(worker.getByTestId('harvest-clock-wrong')).toContainText('η ώρα του κινητού είναι λάθος');
  await worker.getByTestId('harvest-chip').first().click();
  await worker.getByTestId('harvest-more').first().click();
  await worker.getByTestId('harvest-dest-store').click();
  await expect(worker.getByTestId('harvest-save')).toBeDisabled();
  await worker.waitForTimeout(1500);
  expect(srv.all('job_harvest')).toHaveLength(0);         // nothing was recorded or sent

  mockDate.value = SERVER_DATE;                            // the phone's clock is right again: the next server answer clears the doubt
  await worker.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect.poll(() => worker.evaluate(() => JSON.parse(localStorage.getItem('aloni.clock') ?? '{}').offsetMs as number), { timeout: 30_000 }).toBe(0);
  await worker.reload();                                   // the screen reads the clock when it is drawn
  await expect(worker.getByTestId('worker-app')).toBeVisible();
  await worker.getByTestId('worker-tab-harvest').click();
  await worker.getByTestId('harvest-chip').first().click();
  await worker.getByTestId('harvest-more').first().click();
  await worker.getByTestId('harvest-dest-store').click();
  await expect(worker.getByTestId('harvest-clock-wrong')).toHaveCount(0);
  await worker.getByTestId('harvest-save').click();
  await expect.poll(() => srv.all('job_harvest').length, { timeout: 30_000 }).toBe(1);
  await ownerCtx.close(); await workerCtx.close();
});
