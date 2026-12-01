// Screenshots for the evidence pack. Season Demo, 375 px wide, clock 2026-11-20T10:30Z (Fri 20 Nov 12:30 Athens).
const fs = require('fs'); const path = require('path');
const L = require('./lib.cjs');
const INDEX = []; const add = (file, state) => INDEX.push({ file, state });
async function reset(page, hash = '#/demo/today') { await page.goto(L.BASE + '/' + hash); await page.reload(); await page.waitForTimeout(1200); }
async function sheetShots(page, base, state) {
  await page.waitForTimeout(900);
  await L.shot(page, base + '-first.png'); add(base + '-first.png', state + ' (first view, 375x812)');
  const sheetBody = page.locator('.ds-sheet-body').last();
  if (await sheetBody.count()) {
    for (let i = 0; i < 4; i++) {
      const extra = await sheetBody.evaluate((b) => b.scrollHeight - b.clientHeight);
      if (extra <= 2) break;
      const vp = page.viewportSize(); await page.setViewportSize({ width: 375, height: Math.min(vp.height + extra + 10, 7000) }); await page.waitForTimeout(400);
    }
    if (page.viewportSize().height > 812) { await L.shot(page, base + '-all.png'); add(base + '-all.png', state + ` (whole sheet content: viewport stretched to 375x${page.viewportSize().height} so nothing is cut; layout otherwise unchanged)`); }
    await page.setViewportSize({ width: 375, height: 812 });
  } else { await L.shot(page, base + '-full.png', true); add(base + '-full.png', state + ' (full page)'); }
}
(async () => {
  // ---------- dsf 2: Σήμερα in tr/en, forms first views ----------
  {
    const { browser, page, errors } = await L.open({ dsf: 2 });
    await L.loadSeason(page);
    for (const [code, lc] of [['TR', 'tr'], ['EN', 'en']]) {
      await L.setLang(page, code); await L.tab(page, 'today'); await page.getByTestId('today-counts').waitFor(); await L.scrollTop(page); await page.waitForTimeout(1200);
      await L.shot(page, `today-${lc}-noon-first.png`); add(`today-${lc}-noon-first.png`, `Σήμερα, ${lc}, owner, season Demo, 12:30 Athens, first viewport 375x812 @2x`);
      await L.shot(page, `today-${lc}-noon-full.png`, true); add(`today-${lc}-noon-full.png`, `Σήμερα, ${lc}, full page @2x`);
    }
    await L.setLang(page, 'EL'); await L.tab(page, 'today'); await page.getByTestId('today-counts').waitFor();
    // forms (first view @2x + full @1x later)
    for (const [tid, name, label] of [['spray-open', 'form-spray', 'Spray form «Νέος ψεκασμός» (Σήμερα → Νέος ψεκασμός)'], ['harvest-open', 'form-harvest', 'Harvest form «Καταγραφή συγκομιδής» (Σήμερα → Καταγραφή συγκομιδής)'], ['job-open', 'form-job', 'Job form «Ανάθεση εργασίας» (Σήμερα → + Ανάθεση)']]) {
      await reset(page); await page.getByTestId(tid).click(); await page.waitForTimeout(1200); await L.scrollTop(page); await page.waitForTimeout(300);
      await L.shot(page, `${name}-el-first@2x.png`); add(`${name}-el-first@2x.png`, `${label}, first view @2x`);
      await L.shot(page, `${name}-el-full@2x.png`, true); add(`${name}-el-full@2x.png`, `${label}, full page @2x`);
    }
    // order form: Παραγγελίες → Πελάτες → Πελάτης Α
    await reset(page); await L.tab(page, 'orders'); await page.waitForTimeout(1200); await page.getByTestId('open-customers').click(); await page.waitForTimeout(800);
    await L.scrollTop(page); await L.shot(page, 'customers-el-first@2x.png'); add('customers-el-first@2x.png', 'Πελάτες list (Παραγγελίες → Πελάτες), first view @2x');
    await page.getByTestId('customer').first().click(); await page.waitForTimeout(800); await L.scrollTop(page);
    await L.shot(page, 'form-order-el-first@2x.png'); add('form-order-el-first@2x.png', 'Order form: customer page «Πελάτης Α» (Παραγγελίες → Πελάτες → Πελάτης Α), first view @2x');
    await L.shot(page, 'form-order-el-full@2x.png', true); add('form-order-el-full@2x.png', 'Order form: customer page «Πελάτης Α», full page @2x (the new-order part is below the first view)');
    fs.writeFileSync(path.join(L.EV, 'shots-errors-dsf2.json'), JSON.stringify(errors, null, 1));
    await browser.close();
  }
  // ---------- dsf 1: tabs, sheets from Σήμερα, worker ----------
  {
    const { browser, page, errors } = await L.open({ dsf: 1 });
    await L.loadSeason(page);
    for (const t of ['crops', 'parcels', 'orders', 'more', 'stock']) {
      await L.tab(page, t); await page.waitForTimeout(1500); await L.scrollTop(page); await page.waitForTimeout(300);
      const nm = t === 'stock' ? 'stock' : t;
      const what = { crops: 'Φυτά tab', parcels: 'Χωράφια tab', orders: 'Παραγγελίες tab', more: 'Άλλα tab', stock: 'Αποθήκη (products/inputs) screen, Άλλα → Αποθήκη (not a bottom tab)' }[t];
      await L.shot(page, `tab-${nm}-el-first.png`); add(`tab-${nm}-el-first.png`, `${what}, el, first viewport`);
      await L.shot(page, `tab-${nm}-el-full.png`, true); add(`tab-${nm}-el-full.png`, `${what}, el, full page`);
    }
    await L.tab(page, 'today'); await page.getByTestId('today-counts').waitFor();
    await L.shot(page, 'tab-today-el-first@1x.png'); add('tab-today-el-first@1x.png', 'Σήμερα tab, el, first viewport @1x (same state as today-el-noon-first.png)');
    const ONE = [
      ['bell', 'sheet-bell', 'Σήμερα → bell: sheet «Τι νέο υπάρχει»'],
      ['share-open', 'screen-share', 'Σήμερα → share icon: screen «Εικόνα για κοινοποίηση»'],
      ['weather-open', 'sheet-weather', 'Σήμερα → weather card: sheet «Καιρός»'],
      ['urgent-action', 'sheet-wait-urgent', 'Σήμερα → «Δείτε γιατί» (urgent line): wait sheet «Ρόκα» (Ράχη)'],
      ['today-register', 'screen-register', 'Σήμερα → «Αρχείο ψεκασμών: 10 εγγραφές…»: register screen (switches to Άλλα)'],
      ['num-cut', 'sheet-cut', 'Σήμερα → big number «5 φυτεύσεις»: sheet «Κοπή σήμερα»'],
      ['cut-free-spinach', 'sheet-crop-spinach', 'Σήμερα → cut row «Σπανάκι · Μεγάλος Κάμπος»: crop sheet «Σπανάκι» (each free cut row opens its crop sheet)'],
      ['quick-open', 'sheet-quickadd', 'Σήμερα → floating «+»: sheet «Γρήγορη προσθήκη»'],
      ['today-held', 'today-held-open', 'Σήμερα → «6 φυτεύσεις σε αναμονή…»: the fold opens in place'],
      ['loads-line', 'sheet-loads', 'Σήμερα → «Για αύριο λείπουν 48 κλούβες…»: sheet «Αύριο φεύγουν»'],
      ['job-planned', 'sheet-job-overdue', 'Σήμερα → overdue job card «Πράσο · Ανατολικό · Ελένη»: job sheet'],
      ['tasks-counts', 'sheet-jobs', 'Σήμερα → «Αύριο 2 · Αργότερα 2»: sheet «Εργασίες»'],
      ['today-who-more', 'today-who-open', 'Σήμερα → «Αναλυτικά (2)»: the fold opens in place'],
      ['history-open', 'screen-history', 'Σήμερα → «Όλο το ιστορικό»: screen «Ιστορικό»'],
    ];
    for (const [tid, base, label] of ONE) {
      await reset(page); await page.getByTestId('today-counts').waitFor();
      if (tid === 'cut-free-spinach') await page.locator('[data-testid="cut-today"] > [data-testid="cut"]', { hasText: 'Μεγάλος Κάμπος' }).click();
      else if (tid === 'job-planned') await page.getByTestId('job-planned').first().click();
      else if (tid === 'today-who-more') await page.locator('[data-testid="today-who-more"] > summary').click();
      else await page.getByTestId(tid).click();
      await page.waitForTimeout(900);
      if (tid === 'today-held' || tid === 'today-who-more') {
        const box = tid === 'today-held' ? '[data-testid="cut-held-group"]' : '[data-testid="today-who-more"]';
        await page.locator(box).scrollIntoViewIfNeeded(); await page.evaluate((b) => { const e = document.querySelector(b); window.scrollTo(0, e.getBoundingClientRect().top + scrollY - 70); }, box); await page.waitForTimeout(400);
        await L.shot(page, base + '-view.png'); add(base + '-view.png', label + ' (viewport scrolled to the fold)');
        await L.shot(page, base + '-full.png', true); add(base + '-full.png', label + ' (full page with the fold open)');
      } else await sheetShots(page, base, label);
    }
    // forms at 1x full page
    for (const [tid, name] of [['spray-open', 'form-spray'], ['harvest-open', 'form-harvest'], ['job-open', 'form-job']]) {
      await reset(page); await page.getByTestId(tid).click(); await page.waitForTimeout(1000);
    }
    // worker view (el, then hi)
    await reset(page, '#/demo/more'); await L.tab(page, 'more'); await page.getByTestId('open-worker-view').click(); await page.getByTestId('worker-app').waitFor(); await page.waitForTimeout(1200);
    for (const lc of ['el', 'hi']) {
      if (lc === 'hi') { await page.getByTestId('worker-lang-toggle').click().catch(() => {}); await page.getByTestId('worker-lang').getByRole('button', { name: 'हिन्दी' }).click(); await page.waitForTimeout(1000); }
      for (const wt of ['jobs', 'harvest', 'observe']) {
        await page.getByTestId(`worker-tab-${wt}`).click(); await page.waitForTimeout(900); await L.scrollTop(page); await page.waitForTimeout(300);
        await L.shot(page, `worker-${wt}-${lc}-first.png`); add(`worker-${wt}-${lc}-first.png`, `Worker view (Άλλα → Προβολή εργάτη (επίδειξη)), tab ${wt}, ${lc}, first viewport (privacy card «Τα δεδομένα σας» not yet acknowledged)`);
        await L.shot(page, `worker-${wt}-${lc}-full.png`, true); add(`worker-${wt}-${lc}-full.png`, `Worker view, tab ${wt}, ${lc}, full page`);
      }
    }
    fs.writeFileSync(path.join(L.EV, 'shots-errors-dsf1.json'), JSON.stringify(errors, null, 1));
    await browser.close();
  }
  fs.writeFileSync(path.join(L.EV, 'shots-index.json'), JSON.stringify(INDEX, null, 1));
  console.log('shots', INDEX.length);
})();
