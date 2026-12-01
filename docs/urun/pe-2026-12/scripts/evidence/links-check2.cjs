// Extra link checks: a harvest to the store moves the store row; client rows in the board crop sheet; store row sheet; customer page links.
const L = require('./lib.cjs');
const tid = (p, id) => p.getByTestId(id);
(async () => {
  const { browser, page, errors } = await L.open(); await L.loadSeason(page);
  await L.tab(page, 'orders'); await page.waitForTimeout(1200);
  const before = (await tid(page, 'store-row').filter({ hasText: 'Σπανάκι' }).innerText()).replace(/\s+/g, ' ');
  await L.tab(page, 'today'); await tid(page, 'harvest-open').click(); await page.waitForTimeout(800);
  await page.locator('div', { has: page.locator('h3', { hasText: /^Μεγάλος Κάμπος$/ }) }).getByTestId('harvest-chip').filter({ hasText: /^\s*Σπανάκι\s*$/ }).first().click();
  await tid(page, 'harvest-crates').fill('12'); await tid(page, 'harvest-cutby-option').filter({ hasText: 'Νίκος' }).click(); await tid(page, 'harvest-dest-store').click();
  await page.locator('main button', { hasText: /^Καταγραφή$/ }).click(); await page.waitForTimeout(1000);
  await L.tab(page, 'orders'); await page.waitForTimeout(1200);
  const after = (await tid(page, 'store-row').filter({ hasText: 'Σπανάκι' }).innerText()).replace(/\s+/g, ' ');
  console.log('store Σπανάκι before/after a 12-crate harvest to the store:', before, '=>', after);
  console.log('board Σπανάκι after:', (await tid(page, 'tomorrow-row').filter({ hasText: 'Σπανάκι' }).innerText()).replace(/\s+/g, ' '));
  await tid(page, 'tomorrow-open').filter({ hasText: 'Σπανάκι' }).click(); await page.waitForTimeout(800);
  const cust = page.locator('.ds-sheet [data-testid="tomorrow-customer"]').first();
  console.log('crop sheet client row tappable:', await cust.evaluate((e) => e.matches('button,a,[role=button]') || !!e.querySelector('button:not([data-testid="tomorrow-loaded"])')), '| text:', (await cust.innerText()).replace(/\s+/g, ' '));
  console.log('crop sheet text after harvest:', (await page.locator('.ds-sheet-body').last().innerText()).replace(/\n+/g, ' / '));
  await tid(page, 'sheet-close').click(); await page.waitForTimeout(500);
  // Today what-happened after the harvest
  await L.tab(page, 'today'); await page.waitForTimeout(1200);
  console.log('Today what-happened after harvest:', (await tid(page, 'what-happened').innerText()).replace(/\n+/g, ' / '));
  console.log('Today loads line after harvest:', await tid(page, 'loads-line').innerText());
  // customer page: any link to dispatch or money
  await L.tab(page, 'orders'); await page.waitForTimeout(1000); await tid(page, 'open-customers').click(); await page.waitForTimeout(600); await tid(page, 'customer').first().click(); await page.waitForTimeout(600);
  console.log('customer page buttons:', JSON.stringify(await page.locator('main button, main a').allInnerTexts()));
  console.log('ERR', errors);
  await browser.close();
})();
