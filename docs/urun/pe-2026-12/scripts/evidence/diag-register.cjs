const L = require('./lib.cjs');
(async () => {
  const { browser, page } = await L.open(); await L.loadSeason(page);
  await page.getByTestId('today-register').click(); await page.waitForTimeout(1500);
  console.log((await page.locator('main').innerText()).replace(/\n+/g, ' / ').slice(0, 1800));
  await browser.close();
})();
