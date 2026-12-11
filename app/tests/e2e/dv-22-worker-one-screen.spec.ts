import { expect, test, type Page } from '@playwright/test';
import { athensDateTime, DAY_MS, TEST_NOW } from '../helpers/clock';
import { fixClock } from './helpers/clock';
import { iphone } from './helpers/iphone';
import { goTab, openOrders, openSettings, openWorkerView, showOrdersSection } from './helpers/tabs';
import { pickWorkerLang } from './helpers/worker-lang';
import { loadDemoAndSettle } from './helpers/demo';

// dv-22 (design v2, S13b): the worker home is ONE screen, with no tab bar. Order: header -> «Επανείσοδος» -> data notice (until «Κατάλαβα») -> my jobs -> open jobs -> notes -> done (closed).
// Two 72 px buttons at the bottom open the harvest and observation forms; «Επιστροφή» comes back. Heights are Chromium 375x812 with the full-season Demo (WebKit is read in CI).
test.use({ serviceWorkers: 'block' });
const tomorrow = athensDateTime(Date.parse(TEST_NOW) + DAY_MS).slice(0, 10);
const data = { 'klv.db.cfg': { products: [{ id: 'sp', name: 'Σπανάκι' }], clients: [{ id: 'c1', name: 'Λαϊκή Νίκαιας' }] }, [`klv.db.day.${tomorrow}`]: { orders: { c1: { sp: 6 } } } };
const FILE = { name: 'k.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify({ app: 'klouves', at: TEST_NOW, data })) };

async function seasonWorker(page: Page, withOrders = false, open = true): Promise<void> {
  await page.setViewportSize({ width: 375, height: 812 });
  await fixClock(page); await iphone(page); await openSettings(page);
  await loadDemoAndSettle(page, 'demo-season-load');
  await expect(page.getByTestId('demo-banner')).toBeVisible();
  if (withOrders) { await openOrders(page, 'klouves'); await page.getByTestId('orders-file').setInputFiles(FILE); await showOrdersSection(page, 'loads'); await expect(page.getByTestId('tomorrow-row').first()).toBeVisible(); }
  if (open) await openWorker(page);
}
async function openWorker(page: Page): Promise<void> {
  await goTab(page, 'more'); await openWorkerView(page); await page.getByRole('button', { name: 'Νίκος' }).click();
  await expect(page.getByTestId('worker-app')).toBeVisible();
}
const top = (page: Page, id: string) => page.getByTestId(id).first().evaluate((e) => Math.round(e.getBoundingClientRect().top + window.scrollY));
const settle = async (page: Page) => { await expect(page.getByTestId('worker-job').first()).toBeVisible(); await expect(page.getByTestId('note-text')).toBeVisible(); };   // the notes box draws last (it reads its own mode first)

for (const [lng, name] of [['el', null], ['hi', 'हिन्दी']] as const) {
  test(`${lng}: one screen, no tab bar; re-entry block first, the notice until acknowledged; my jobs, open jobs, notes, done (closed); first job top <= 450, page <= 2000`, async ({ page }) => {
    test.setTimeout(90_000);
    await seasonWorker(page);
    if (name) await pickWorkerLang(page, name);
    await settle(page);
    // no tab bar: nothing in the worker app is a tab list, a tray or the old «Δουλειές» tab; the two bottom buttons are plain buttons (no pressed state)
    await expect(page.getByTestId('worker-tray')).toHaveCount(0);
    await expect(page.getByTestId('worker-tab-jobs')).toHaveCount(0);
    await expect(page.getByTestId('worker-app').locator('[role="tablist"], [role="tab"]')).toHaveCount(0);
    const bar = page.getByTestId('worker-actions').locator('button');
    await expect(bar).toHaveCount(2);
    await expect(page.getByTestId('worker-actions').locator('[aria-pressed]')).toHaveCount(0);
    for (const b of await bar.all()) expect((await b.boundingBox())!.height).toBeGreaterThanOrEqual(72);

    // the notice is open and FIRST while it is not acknowledged; the re-entry block follows it, then the jobs
    await expect(page.getByTestId('worker-data')).toHaveAttribute('open', '');
    // hata-65 (kept as it is): the re-entry line is inside the first 812 px even with the notice open, so the block sits right under the header and the open notice follows it (PLAN S13b said notice first; the two cannot both hold)
    expect(await top(page, 'worker-rei'), 're-entry block above the open notice').toBeLessThan(await top(page, 'worker-data'));
    expect(await top(page, 'worker-data'), 'the open notice above my jobs').toBeLessThan(await top(page, 'worker-job'));
    await page.getByTestId('worker-data-ack').click();
    await expect(page.getByTestId('worker-data')).not.toHaveAttribute('open', '');
    await expect(page.getByTestId('worker-data-ack')).toHaveCount(0);
    await settle(page);

    // after «Κατάλαβα» the notice leaves the top (it stays reachable at the bottom: nothing is deleted) and the first own job is within 450 px
    expect(await top(page, 'worker-data'), 'the acknowledged notice is below the jobs').toBeGreaterThan(await top(page, 'worker-job'));
    expect(await top(page, 'worker-rei'), 'the re-entry block is the first block under the header').toBeLessThan(await top(page, 'worker-job'));
    // The Demo (practice) view carries three things a signed-in worker never has: the Demo strip, the «Εργάτης» chooser and the exit button. They are measured and counted separately: the numbers below are
    // the raw Demo page for Greek (first job <= 450 raw) and the page without those practice-only parts for both languages (a Hindi page also carries the review banner and a longer, two-language re-entry line).
    const practice = await page.evaluate(() => {
      const head = document.querySelector('.worker-head')!.getBoundingClientRect().bottom; const rei = document.querySelector('[data-testid="worker-rei"]')!.getBoundingClientRect().top;
      const strip = document.querySelector<HTMLElement>('[data-testid="demo-banner"]')!; const exit = document.querySelector<HTMLElement>('[data-testid="worker-exit"]')!;
      return { above: Math.round(rei - head + strip.offsetHeight), exit: exit.offsetHeight + parseFloat(getComputedStyle(exit).marginBottom) + parseFloat(getComputedStyle(exit).marginTop) };
    });
    const firstJob = await top(page, 'worker-job');
    expect(firstJob - (lng === 'el' ? 0 : practice.above), `first own job top ${firstJob} (practice-only parts above it: ${practice.above})`).toBeLessThanOrEqual(450);
    const order = ['worker-rei', 'worker-job', 'worker-board', 'note-text', 'worker-done', 'worker-data', 'worker-actions'];
    const placed = await page.evaluate((ids) => ids.map((id) => document.querySelector(`[data-testid="${id}"]`)!).map((e, i, all) => i === 0 || !!(all[i - 1]!.compareDocumentPosition(e) & Node.DOCUMENT_POSITION_FOLLOWING)), order);   // document order (the bottom bar sticks to the screen, so its top says nothing)
    expect(placed, `order ${order.join(' < ')}`).toEqual(order.map(() => true));
    const tops: number[] = []; for (const id of order.slice(0, -1)) tops.push(await top(page, id));
    expect(tops, 'and on the page, top to bottom').toEqual([...tops].sort((a, b) => a - b));
    const height = await page.evaluate(() => document.documentElement.scrollHeight);
    expect(height - practice.above - practice.exit, `worker home ${height} px, of which practice-only ${practice.above + practice.exit}`).toBeLessThanOrEqual(2000);

    // «Έχουν γίνει» is closed, with its count, and every control is at least 72 px (the closed list too)
    await expect(page.getByTestId('worker-done')).not.toHaveAttribute('open', '');
    await expect(page.getByTestId('worker-done-summary')).toBeVisible();
    const small = await page.getByTestId('worker-app').evaluate((app) => Array.from(app.querySelectorAll('button, summary, input:not([hidden])')).map((el) => ({ id: (el as HTMLElement).dataset.testid ?? el.tagName, w: el.getBoundingClientRect().width, h: Math.round((el as HTMLElement).offsetHeight) })).filter((s) => s.w > 0 && s.h < 72));
    expect(small).toEqual([]);
  });
}

test('harvest and observation are one tap from home; «Επιστροφή» comes back; the re-entry block stays on top of both forms', async ({ page }) => {
  await seasonWorker(page);
  await settle(page);
  for (const [id, probe] of [['harvest', 'harvest-more'], ['observe', 'observe-save']] as const) {
    await page.getByTestId(`worker-tab-${id}`).click();                       // ONE tap
    await expect(page.getByTestId(probe)).toBeVisible();
    await expect(page.getByTestId('worker-job')).toHaveCount(0);              // the jobs are not under the form
    await expect(page.getByTestId('worker-rei-line').first()).toBeVisible();
    const back = page.getByTestId('worker-form-back');
    await expect(back).toHaveText('Επιστροφή');
    expect((await back.boundingBox())!.height).toBeGreaterThanOrEqual(72);
    await back.click();
    await expect(page.getByTestId('worker-job').first()).toBeVisible();
    await expect(page.getByTestId('worker-actions').locator('button')).toHaveCount(2);
  }
});

test('«Έχουν γίνει» is closed and opens from its summary (only closed/open and a non-empty list are checked here; the newest-first order is asserted in worker-done-order.spec.ts and worker-newest-first.test.ts)', async ({ page }) => {
  await seasonWorker(page);
  await settle(page);
  const list = page.getByTestId('worker-done');
  await expect(list).toBeVisible();
  await page.getByTestId('worker-done-summary').click();
  await expect(list).toHaveAttribute('open', '');
  const lines = await list.getByTestId('worker-finished').allInnerTexts();
  expect(lines.length).toBeGreaterThan(0);
});

test('the worker home has no customer name, price, stock or order (escape attempt: orders imported with a customer before the worker view)', async ({ page }) => {
  test.setTimeout(90_000);
  await seasonWorker(page, true);
  await settle(page);
  for (const view of ['home', 'harvest', 'observe'] as const) {
    if (view !== 'home') await page.getByTestId(`worker-tab-${view}`).click();
    const body = await page.getByTestId('worker-app').innerText();
    for (const secret of ['Λαϊκή Νίκαιας', 'Πελάτης', '€']) expect(body, `${view}: no «${secret}»`).not.toContain(secret);
    await expect(page.locator('[data-testid*="customer"], [data-testid*="order"], [data-testid*="price"], [data-testid*="stock"], nav.tabs'), `${view}: no owner element`).toHaveCount(0);
    if (view !== 'home') await page.getByTestId('worker-form-back').click();
  }
});

test('escape attempt: with the label UNSIGNED the re-entry block on the one screen says «άγνωστο», above my jobs, with no time', async ({ page }) => {
  await seasonWorker(page, false, false);
  await page.evaluate(() => new Promise<void>((done) => {
    const r = indexedDB.open('aloni');
    r.onsuccess = () => {
      const tx = r.result.transaction(['label_uses'], 'readwrite'); const st = tx.objectStore('label_uses'); const all = st.getAll();
      all.onsuccess = () => { for (const l of all.result as Array<Record<string, unknown>>) st.put({ ...l, sign_off: null }); };
      tx.oncomplete = () => { r.result.close(); done(); };
    };
  }));
  await page.reload();
  await openWorker(page);
  const line = page.getByTestId('worker-rei-line').first();
  await expect(line).toHaveAttribute('data-state', 'unknown');
  await expect(line).toContainText('Επανείσοδος: άγνωστο');
  expect(await line.innerText()).not.toMatch(/\d{1,2}:\d{2}/);
  await expect(page.getByTestId('worker-job').first()).toBeVisible();
  expect(await top(page, 'worker-rei')).toBeLessThan(await top(page, 'worker-job'));
});
