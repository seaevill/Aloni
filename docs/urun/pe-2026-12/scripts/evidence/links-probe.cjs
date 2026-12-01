// Probes the links between order, job, harvest, store, dispatch and client screens: for each element, is it tappable, and what opens.
const fs = require('fs'); const path = require('path');
const L = require('./lib.cjs');
const tid = (p, id) => p.getByTestId(id);
const out = [];
async function state(page) {
  return page.evaluate(() => {
    const sh = [...document.querySelectorAll('.ds-sheet')].filter((e) => e.checkVisibility()).pop();
    const h1 = [...document.querySelectorAll('main h1')].find((e) => e.checkVisibility());
    return { sheet: sh ? sh.querySelector('h2')?.textContent?.trim() : '', sheetText: sh ? sh.querySelector('.ds-sheet-body')?.innerText.replace(/\n+/g, ' / ').slice(0, 900) : '', h1: h1?.textContent?.trim(), hash: location.hash, H: document.documentElement.scrollHeight };
  });
}
async function probe(page, name, loc) {
  const n = await loc.count();
  if (!n) { out.push({ name, present: false }); return; }
  const el = loc.first();
  const info = await el.evaluate((e) => ({ tag: e.tagName.toLowerCase(), role: e.getAttribute('role'), tappable: e.matches('button, a, summary, [role=button]') || !!e.closest('button, a, summary, [role=button]'), cursor: getComputedStyle(e).cursor, text: e.innerText.replace(/\s+/g, ' ').trim().slice(0, 160) }));
  const before = await state(page);
  let opens = 'not tappable (no button/link role)';
  if (info.tappable) {
    await el.scrollIntoViewIfNeeded(); await el.click(); await page.waitForTimeout(900);
    const after = await state(page);
    opens = after.sheet && after.sheet !== before.sheet ? `sheet «${after.sheet}»: ${after.sheetText}` : after.h1 !== before.h1 || after.hash !== before.hash ? `screen «${after.h1}» ${after.hash}` : after.H !== before.H ? 'changes in place' : 'no visible change';
  }
  out.push({ name, present: true, ...info, opens });
  console.log('#', name, '|', info.tappable ? 'TAP' : '-', '|', info.text.slice(0, 80), '=>', opens.slice(0, 400));
}
async function fresh(page, hash) { await page.goto(L.BASE + '/' + hash); await page.reload(); await page.waitForTimeout(1500); }
(async () => {
  const { browser, page, errors } = await L.open(); await L.loadSeason(page);
  const O = '#/demo/orders';
  await fresh(page, O); await probe(page, 'Orders: board crop row title (Σπανάκι)', tid(page, 'tomorrow-open').filter({ hasText: 'Σπανάκι' }));
  await fresh(page, O); await probe(page, 'Orders: board row chip «Λείπουν»', tid(page, 'tomorrow-row').filter({ hasText: 'Σπανάκι' }).getByTestId('tomorrow-chip'));
  await fresh(page, O); await probe(page, 'Orders: dispatch client card (Πελάτης Α)', tid(page, 'dispatch-client').first());
  await fresh(page, O); await probe(page, 'Orders: dispatch item line (Σπανάκι: 8)', tid(page, 'dispatch-item').first());
  await fresh(page, O); await probe(page, 'Orders: dispatch «σε αναμονή» mark', tid(page, 'dispatch-held').first());
  await fresh(page, O); await probe(page, 'Orders: store row (Σπανάκι)', tid(page, 'store-row').filter({ hasText: 'Σπανάκι' }));
  await fresh(page, O); await probe(page, 'Orders: store «Αύριο φεύγουν: 48»', tid(page, 'store-tomorrow'));
  await fresh(page, O); await probe(page, 'Orders: 7-day cut number', tid(page, 'today-cut7-big'));
  await fresh(page, O); await probe(page, 'Orders: per-crop week block (Σπανάκι)', tid(page, 'orders-spinach'));
  await fresh(page, O); await probe(page, 'Orders: four-weeks row', tid(page, 'fourweeks-row').first());
  // customers
  await fresh(page, O); await tid(page, 'open-customers').click(); await page.waitForTimeout(800); await tid(page, 'customer').first().click(); await page.waitForTimeout(800);
  await tid(page, 'order-crop-spinach').click(); await tid(page, 'order-crates').fill('10'); await tid(page, 'order-save').click(); await page.waitForTimeout(900);
  await probe(page, 'Customer page: saved order row', tid(page, 'customer-order').first());
  const custText = (await page.locator('main').innerText()).replace(/\n+/g, ' / ');
  out.push({ name: 'Customer page text after adding 10 Σπανάκι', text: custText.slice(0, 700) });
  // after the order: board and dispatch tomorrow
  await fresh(page, O);
  const sp = (await tid(page, 'tomorrow-row').filter({ hasText: 'Σπανάκι' }).innerText()).replace(/\n+/g, ' / ');
  await tid(page, 'dispatch-tomorrow').click(); await page.waitForTimeout(500);
  const disp = (await tid(page, 'dispatch-client').allInnerTexts()).map((x) => x.replace(/\n+/g, ' / '));
  out.push({ name: 'After the new order: board Σπανάκι row', text: sp }); out.push({ name: 'After the new order: dispatch tomorrow', text: disp.join(' || ') });
  console.log('board after order:', sp); console.log('dispatch tomorrow after order:', disp.join(' || '));
  // Today: job sheet and its planting rows; crop sheet plantings; loads sheet crop
  const T = '#/demo/today';
  await fresh(page, T); await tid(page, 'job-planned').first().click(); await page.waitForTimeout(900);
  const jobRows = page.locator('.ds-sheet .ds-row'); out.push({ name: 'Job sheet: number of rows/buttons', text: String(await jobRows.count()) + ' rows: ' + (await jobRows.allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')).join(' | ') });
  await probe(page, 'Job sheet: planting row (Πράσο · Ανατολικό)', page.locator('.ds-sheet button', { hasText: 'Πράσο' }));
  await fresh(page, T); await tid(page, 'loads-line').click(); await page.waitForTimeout(800); await probe(page, 'Loads sheet: crop title (Σπανάκι)', page.locator('.ds-sheet [data-testid="tomorrow-open"]', { hasText: 'Σπανάκι' }));
  await fresh(page, T); await page.locator('[data-testid="cut-today"] > [data-testid="cut"]', { hasText: 'Μεγάλος Κάμπος' }).click(); await page.waitForTimeout(800); await probe(page, 'Crop sheet Σπανάκι: planting row Μεγάλος Κάμπος', page.locator('.ds-sheet button, .ds-sheet [role=button]', { hasText: 'Μεγάλος Κάμπος' }));
  // History harvest row
  await fresh(page, T); await tid(page, 'history-open').click(); await page.waitForTimeout(1200); await probe(page, 'Ιστορικό: harvest row', page.locator('main [data-testid="harvest"]').first());
  // Harvest form destination
  await fresh(page, T); await tid(page, 'harvest-open').click(); await page.waitForTimeout(800); await tid(page, 'harvest-dest-dispatch').click(); await page.waitForTimeout(400);
  out.push({ name: 'Harvest form, «Απευθείας φόρτωση» chosen: fields shown', text: (await page.locator('main label.field').allInnerTexts()).map((x) => x.trim()).join(' | ') + ' / note: ' + ((await page.locator('main p.muted').allInnerTexts()).find((x) => /παραλήπ|πελάτ/i.test(x)) || '') });
  // Ταμείο
  await fresh(page, '#/demo/more'); await L.tab(page, 'more'); await tid(page, 'open-money').click(); await page.waitForTimeout(1200);
  out.push({ name: 'Ταμείο (Άλλα → Ταμείο) text', text: (await page.locator('main').innerText()).replace(/\n+/g, ' / ').slice(0, 1500), tids: [...new Set(await page.evaluate(() => [...document.querySelectorAll('main [data-testid]')].filter((e) => e.checkVisibility()).map((e) => e.getAttribute('data-testid'))))].join(' ') });
  console.log('MONEY', out[out.length - 1].text.slice(0, 1500)); console.log('MONEY TIDS', out[out.length - 1].tids);
  fs.writeFileSync(path.join(L.EV, 'links-probe.json'), JSON.stringify({ out, errors }, null, 1));
  console.log('ERR', errors);
  await browser.close();
})();
