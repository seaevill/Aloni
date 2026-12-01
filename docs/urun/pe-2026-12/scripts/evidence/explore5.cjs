const L = require('./lib.cjs');
const txt = async (page, sel) => (await page.locator(sel).last().innerText()).replace(/\n\n+/g, '\n');
async function reset(page, hash = '#/demo/today') { await page.goto(L.BASE + '/' + hash); await page.reload(); await page.waitForTimeout(1200); }
(async () => {
  const { browser, page, errors } = await L.open();
  await L.loadSeason(page);
  await L.tab(page, 'parcels'); await page.waitForTimeout(800);
  await page.getByTestId('parcel-open').filter({ hasText: 'Πευκάκια' }).click(); await page.waitForTimeout(1200);
  console.log('=== PARCEL hash', page.url(), 'H', await page.evaluate(() => document.documentElement.scrollHeight), '\n', (await txt(page, 'main')).slice(0, 3500));
  console.log('TIDS', [...new Set(await page.evaluate(() => [...document.querySelectorAll('main [data-testid], [data-testid^=sheet] [data-testid]')].filter((e) => e.checkVisibility()).map((e) => e.getAttribute('data-testid'))))].join(' '));
  await reset(page); await page.getByTestId('weather-open').click(); await page.waitForTimeout(800);
  const hrs = page.locator('.ds-sheet-body button'); console.log('weather buttons', await hrs.count(), await hrs.allInnerTexts());
  await page.locator('.ds-sheet-body button', { hasText: '15:00' }).click(); await page.waitForTimeout(800);
  console.log('=== HOUR 15:00\n', await txt(page, '.ds-sheet'));
  for (const [tid, nm] of [['quick-open', 'QUICK'], ['urgent-action', 'WAIT'], ['tasks-counts', 'JOBS'], ['num-cut', 'CUT']]) {
    await reset(page); await page.getByTestId(tid).click(); await page.waitForTimeout(900);
    console.log(`=== ${nm}\n`, (await txt(page, '.ds-sheet')).slice(0, 2500));
  }
  await reset(page); await page.getByTestId('job-planned').first().click(); await page.waitForTimeout(900); console.log('=== JOB\n', (await txt(page, '.ds-sheet')).slice(0, 2500));
  await reset(page); await page.locator('[data-testid="cut-today"] > [data-testid="cut"]', { hasText: 'Μεγάλος Κάμπος' }).click(); await page.waitForTimeout(900); console.log('=== CROP\n', (await txt(page, '.ds-sheet')).slice(0, 2500));
  await reset(page); await page.getByTestId('history-open').click(); await page.waitForTimeout(1200); console.log('=== HISTORY\n', (await txt(page, 'main')).slice(0, 3000));
  console.log('ERR', errors);
  await browser.close();
})();
