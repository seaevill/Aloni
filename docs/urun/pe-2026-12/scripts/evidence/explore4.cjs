const L = require('./lib.cjs');
(async () => {
  const { browser, page, errors } = await L.open();
  await L.loadSeason(page);
  await L.tab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByTestId('worker-app').waitFor(); await page.waitForTimeout(1000);
  const tabs = await page.locator('[data-testid^="worker-tab-"]').evaluateAll((es) => es.map((e) => e.getAttribute('data-testid')));
  console.log('TABS', tabs);
  for (const t of tabs) {
    await page.getByTestId(t).click(); await page.waitForTimeout(800);
    console.log(`\n=== ${t} H=${await page.evaluate(() => document.documentElement.scrollHeight)}\n` + (await page.locator('[data-testid="worker-app"]').innerText()).replace(/\n\n+/g, '\n').slice(0, 1800));
  }
  console.log('ERR', errors);
  await browser.close();
})();
