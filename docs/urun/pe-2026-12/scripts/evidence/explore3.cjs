const L = require('./lib.cjs');
(async () => {
  const { browser, page, errors } = await L.open();
  await L.loadSeason(page);
  for (const t of ['orders', 'crops', 'parcels', 'more', 'stock']) {
    await L.tab(page, t); await page.waitForTimeout(1500);
    const h = await page.evaluate(() => document.documentElement.scrollHeight);
    const tids = await page.evaluate(() => [...document.querySelectorAll('main [data-testid]')].filter((e) => e.checkVisibility()).map((e) => e.getAttribute('data-testid')));
    console.log(`\n===== ${t} H=${h} URL=${page.url()}\n` + (await page.locator('main').innerText()).replace(/\n\n+/g, '\n').slice(0, 2500));
    console.log('TIDS', [...new Set(tids)].join(' '));
  }
  console.log('ERR', errors);
  await browser.close();
})();
