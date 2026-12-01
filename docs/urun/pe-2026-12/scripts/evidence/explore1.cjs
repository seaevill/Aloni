const L = require('./lib.cjs');
(async () => {
  const { browser, page, errors } = await L.open();
  await L.loadSeason(page);
  console.log('URL', page.url());
  console.log('H', await page.evaluate(() => document.documentElement.scrollHeight));
  console.log(await page.locator('main').innerText());
  console.log('ERR', errors);
  await browser.close();
})();
