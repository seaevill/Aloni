// Looks for text that overflows its box and for horizontal page scroll at 375 px, on the main screens and forms (el).
const fs = require('fs'); const path = require('path');
const L = require('./lib.cjs');
const tid = (p, id) => p.getByTestId(id);
const scan = (page) => page.evaluate(() => {
  const out = [];
  for (const e of document.querySelectorAll('main *, .ds-sheet *, nav.tabs *')) {
    if (!e.checkVisibility() || !e.innerText || e.children.length > 3) continue;
    const s = getComputedStyle(e); if (s.overflowX === 'auto' || s.overflowX === 'scroll') continue;
    if (e.scrollWidth > e.clientWidth + 2 && e.clientWidth > 0 && s.display !== 'inline') out.push({ tag: e.tagName.toLowerCase(), tid: e.getAttribute('data-testid') || e.closest('[data-testid]')?.getAttribute('data-testid') || '', text: e.innerText.replace(/\s+/g, ' ').slice(0, 60), sw: e.scrollWidth, cw: e.clientWidth, y: Math.round(e.getBoundingClientRect().top + scrollY) });
  }
  return { docW: document.documentElement.scrollWidth, items: out };
});
(async () => {
  const res = {};
  for (const [code, lc] of [['EL', 'el'], ['TR', 'tr'], ['EN', 'en']]) {
    const { browser, page } = await L.open(); await L.loadSeason(page); await L.setLang(page, code);
    const go = { today: async () => { await L.tab(page, 'today'); await tid(page, 'today-counts').waitFor(); }, crops: () => L.tab(page, 'crops'), parcels: () => L.tab(page, 'parcels'), orders: () => L.tab(page, 'orders'), more: () => L.tab(page, 'more'),
      harvestForm: async () => { await page.goto(L.BASE + '/#/demo/today'); await page.reload(); await tid(page, 'today-counts').waitFor(); await tid(page, 'harvest-open').click(); },
      sprayForm: async () => { await page.goto(L.BASE + '/#/demo/today'); await page.reload(); await tid(page, 'today-counts').waitFor(); await tid(page, 'spray-open').click(); },
      jobForm: async () => { await page.goto(L.BASE + '/#/demo/today'); await page.reload(); await tid(page, 'today-counts').waitFor(); await tid(page, 'job-open').click(); },
      worker: async () => { await page.goto(L.BASE + '/#/demo/more'); await page.reload(); await L.tab(page, 'more'); await tid(page, 'open-worker-view').click(); await tid(page, 'worker-app').waitFor(); },
      workerHarvest: async () => { await tid(page, 'worker-tab-harvest').click(); } };
    for (const [k, f] of Object.entries(go)) { await f(); await page.waitForTimeout(1200); const r = await scan(page); if (r.docW > 375 || r.items.length) res[`${lc}:${k}`] = r; }
    await browser.close();
  }
  fs.writeFileSync(path.join(L.EV, 'overflow-raw.json'), JSON.stringify(res, null, 1));
  for (const [k, v] of Object.entries(res)) { console.log(k, 'docW', v.docW); v.items.forEach((i) => console.log('   ', i.tag, i.tid, i.sw, '>', i.cw, 'y', i.y, JSON.stringify(i.text))); }
})();
