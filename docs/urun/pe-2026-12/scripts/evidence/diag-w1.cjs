// Diagnostics for W1: the job row and the screens after a worker marks the overdue spray job done.
const L = require('./lib.cjs');
const tid = (p, id) => p.getByTestId(id);
const jobs = (page) => page.evaluate(() => new Promise((ok) => { const o = indexedDB.open('aloni'); o.onsuccess = () => { const q = o.result.transaction('jobs').objectStore('jobs').getAll(); q.onsuccess = () => ok(q.result.filter((j) => j.planned_for === '2026-11-18').map((j) => ({ id: j.id.slice(0, 8), status: j.status, done_at: j.done_at, worker_id: (j.worker_id || '').slice(0, 8), kind: j.kind }))); }; }));
(async () => {
  const { browser, page, errors } = await L.open(); await L.loadSeason(page);
  console.log('before', JSON.stringify(await jobs(page)));
  await L.tab(page, 'more'); await tid(page, 'open-worker-view').click(); await tid(page, 'worker-app').waitFor(); await page.waitForTimeout(700);
  await tid(page, 'worker-data-ack').click(); await page.waitForTimeout(400);
  console.log('worker shown:', await page.locator('.seg button[aria-pressed="true"]').first().innerText());
  await tid(page, 'job-done').first().click(); await page.waitForTimeout(400);
  await tid(page, 'worker-start').fill('2026-11-20T11:30'); await tid(page, 'job-confirm').click(); await page.waitForTimeout(800); console.log('toast at 0.8s:', JSON.stringify(await page.locator('.toast, [data-testid*=toast], [data-testid*=undo]').allInnerTexts())); await page.waitForTimeout(11500);
  console.log('after', JSON.stringify(await jobs(page)));
  console.log('finished cards:', JSON.stringify(await tid(page, 'worker-finished').allInnerTexts()));
  console.log('alerts:', JSON.stringify(await page.locator('[role=alert],[role=status]').allInnerTexts()));
  await tid(page, 'worker-exit').click(); await page.waitForTimeout(800); await L.tab(page, 'today'); await page.waitForTimeout(1200);
  console.log('owner today what-happened:', (await tid(page, 'what-happened').innerText()).replace(/\n+/g, ' / '));
  console.log('owner overdue:', JSON.stringify(await tid(page, 'job-planned').allInnerTexts()));
  console.log('ERR', errors);
  await browser.close();
})();
