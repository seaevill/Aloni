// What the bell holds at 07:00 (it shows «1 new» then) and at 12:30.
const L = require('./lib.cjs');
(async () => {
  for (const c of ['morning', 'noon']) {
    const { browser, page, errors } = await L.open({ clock: L.CLOCKS[c] }); await L.loadSeason(page);
    console.log(c, 'bell aria:', await page.getByTestId('bell').getAttribute('aria-label'));
    await page.getByTestId('bell').click(); await page.waitForTimeout(800);
    console.log(c, 'sheet:', (await page.locator('.ds-sheet').last().innerText()).replace(/\n+/g, ' / '));
    if (c === 'morning') await L.shot(page, 'sheet-bell-0700-first.png');
    console.log('ERR', errors); await browser.close();
  }
})();
