// Κόλιανδρο in Πευκάκια: «ελεύθερη» on Σήμερα while Πευκάκια is under re-entry until Sat 09:00. What does the harvest form say when it is chosen?
const L = require('./lib.cjs');
const tid = (p, id) => p.getByTestId(id);
(async () => {
  const { browser, page, errors } = await L.open(); await L.loadSeason(page);
  console.log('Today cut row:', (await page.locator('[data-testid="cut-today"] > [data-testid="cut"]', { hasText: 'Κόλιανδρο' }).innerText()).replace(/\s+/g, ' '));
  await tid(page, 'harvest-open').click(); await page.waitForTimeout(900);
  const chip = page.locator('div', { has: page.locator('h3', { hasText: /^Πευκάκια$/ }) }).getByTestId('harvest-chip').filter({ hasText: 'Κόλιανδρο' });
  console.log('chip text before:', (await chip.innerText()).replace(/\s+/g, ' '));
  await chip.click(); await page.waitForTimeout(500);
  console.log('blocked msg:', await tid(page, 'harvest-blocked').innerText().catch(() => '(none)'));
  await page.screenshot({ path: L.SHOTS + '/diag-harvest-koliandro-pefkakia.png' });
  // and Σπανάκι Πευκάκια (PHI) for comparison
  await page.locator('div', { has: page.locator('h3', { hasText: /^Πευκάκια$/ }) }).getByTestId('harvest-chip').filter({ hasText: 'Σπανάκι έως' }).first().click(); await page.waitForTimeout(400);
  console.log('blocked msg (Σπανάκι Πευκάκια):', await tid(page, 'harvest-blocked').innerText().catch(() => '(none)'));
  // worker harvest
  await L.tab(page, 'today').catch(() => {}); await page.goto(L.BASE + '/#/demo/more'); await page.reload(); await L.tab(page, 'more'); await tid(page, 'open-worker-view').click(); await tid(page, 'worker-app').waitFor();
  await tid(page, 'worker-tab-harvest').click(); await page.waitForTimeout(600);
  const wchip = page.locator('div', { has: page.locator('h3', { hasText: /^Πευκάκια$/ }) }).getByTestId('harvest-chip').filter({ hasText: 'Κόλιανδρο' });
  console.log('worker chip:', (await wchip.innerText()).replace(/\s+/g, ' '), 'disabled=', await wchip.isDisabled());
  await wchip.click().catch((e) => console.log('click fail', e.message.split('\n')[0])); await page.waitForTimeout(400);
  console.log('worker blocked msg:', await tid(page, 'harvest-blocked').innerText().catch(() => '(none)'));
  console.log('ERR', errors);
  await browser.close();
})();
