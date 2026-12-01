// Diagnostics: where the page is right after a save (O4 owner harvest, W2 worker harvest), and W1 job state after confirm. Timings per step.
const L = require('./lib.cjs');
const tid = (p, id) => p.getByTestId(id);
const T = () => Date.now();
(async () => {
  { // O4
    const { browser, page } = await L.open(); await L.loadSeason(page); await L.scrollTop(page);
    let t = T(); await tid(page, 'harvest-open').click(); console.log('open', T() - t);
    t = T(); await page.locator('div', { has: page.locator('h3', { hasText: /^Μεγάλος Κάμπος$/ }) }).getByTestId('harvest-chip').filter({ hasText: /^\s*Σπανάκι\s*$/ }).first().click(); console.log('chip', T() - t);
    t = T(); await tid(page, 'harvest-crates').click(); console.log('crates click', T() - t);
    t = T(); await tid(page, 'harvest-crates').fill('12'); console.log('fill', T() - t);
    t = T(); await tid(page, 'harvest-cutby-option').filter({ hasText: 'Νίκος' }).click(); console.log('cutby', T() - t);
    t = T(); await tid(page, 'harvest-dest-store').click(); console.log('dest', T() - t);
    console.log('scrollY before save', await page.evaluate(() => scrollY));
    t = T(); await page.locator('main button', { hasText: /^Καταγραφή$/ }).click(); console.log('save', T() - t);
    await page.waitForTimeout(1000);
    const st = await page.evaluate(() => { const m = document.querySelector('[data-testid="harvest-saved"]'); const r = m?.getBoundingClientRect(); return { scrollY, msgTopInViewport: r?.top, msgBottom: r?.bottom, h1: document.querySelector('main h1')?.textContent }; });
    console.log('O4 after save', JSON.stringify(st));
    await L.shot(page, 'diag-O4-right-after-save.png');
    await browser.close();
  }
  { // W2 + W1
    const { browser, page } = await L.open(); await L.loadSeason(page); await L.tab(page, 'more'); await tid(page, 'open-worker-view').click(); await tid(page, 'worker-app').waitFor(); await page.waitForTimeout(700);
    const ackH = await tid(page, 'worker-data').evaluate((e) => Math.round(e.getBoundingClientRect().height)).catch(() => -1); console.log('privacy card height', ackH);
    await tid(page, 'worker-data-ack').click(); await page.waitForTimeout(500);
    // W1
    const before = await page.locator('[data-testid="worker-app"]').innerText();
    await tid(page, 'job-done').first().click(); await page.waitForTimeout(500);
    const end = await tid(page, 'worker-time').inputValue();
    await tid(page, 'worker-start').fill('2026-11-20T11:30'); await page.waitForTimeout(200);
    await tid(page, 'job-confirm').click(); await page.waitForTimeout(1500);
    const after = await page.locator('[data-testid="worker-app"]').innerText();
    console.log('W1 overdue before:', /Καθυστερημένες 1/.test(before), 'after:', /Καθυστερημένες/.test(after));
    console.log('W1 after text (first 900):\n' + after.replace(/\n\n+/g, '\n').slice(0, 900));
    await L.shot(page, 'diag-W1-after-confirm.png', true);
    // W2
    await tid(page, 'worker-tab-harvest').click(); await page.waitForTimeout(600);
    await page.locator('div', { has: page.locator('h3', { hasText: /^Μεγάλος Κάμπος$/ }) }).getByTestId('harvest-chip').filter({ hasText: /^\s*Σπανάκι\s*$/ }).first().click();
    await tid(page, 'harvest-more10').click(); await tid(page, 'harvest-more').click(); await tid(page, 'harvest-more').click(); await tid(page, 'harvest-dest-store').click();
    await page.locator('[data-testid="worker-app"] button', { hasText: /^Καταγραφή$/ }).click(); await page.waitForTimeout(1000);
    const w2 = await page.evaluate(() => { const m = document.querySelector('[data-testid="harvest-saved-line"]'); const r = m?.getBoundingClientRect(); return { scrollY, msgTop: r?.top, msgBottom: r?.bottom }; });
    console.log('W2 after save', JSON.stringify(w2));
    await L.shot(page, 'diag-W2-right-after-save.png');
    await browser.close();
  }
})();
