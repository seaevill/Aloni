// Collects the same rendered strings in el, tr, en (season Demo, noon clock). Output: evidence/language-raw.json
const fs = require('fs'); const path = require('path');
const L = require('./lib.cjs');
const tid = (p, id) => p.getByTestId(id);
const G = {
  today: { go: async (p) => { await L.tab(p, 'today'); await tid(p, 'today-counts').waitFor(); await p.waitForTimeout(900); }, items: [
    ['Screen title', 'main h1.ds-appbar-title'], ['Demo ribbon', '[data-testid=demo-banner]'], ['Subtitle', 'p.ds-appbar-sub'], ['Weather tile: temperature', '[data-testid=wx-tile] >> nth=0'], ['Weather tile: wind', '[data-testid=wx-tile] >> nth=1'], ['Weather tile: rain', '[data-testid=wx-tile] >> nth=3'],
    ['REI line', '[data-testid=rei-line]'], ['Urgent line', '[data-testid=urgent] strong'], ['Urgent action', '[data-testid=urgent-action]'], ['Spray-register line', '[data-testid=today-register]'],
    ['Spray button', '[data-testid=spray-open]'], ['Harvest button', '[data-testid=harvest-open]'], ['Cut block heading', '[data-testid=cut-head] h2'], ['Cut block note', '[data-testid=cut-note]'], ['Cut count', '[data-testid=num-cut]'],
    ['Cut row status chip', '[data-testid=cut-today] > [data-testid=cut] [data-testid=cut-line] >> nth=0'], ['Cut row last-cut line', '[data-testid=cut-last] >> nth=0'], ['Held fold', '[data-testid=today-held]'], ['Field without planting', '[data-testid=cut-empty]'], ['Loads line', '[data-testid=loads-line]'],
    ['Jobs heading', '[data-testid=jobs-head] h2'], ['Assign button', '[data-testid=job-open]'], ['Overdue heading', '[data-testid=jobs-overdue] h3'], ['Overdue job card', '[data-testid=job-planned] >> nth=0'], ['Upcoming jobs row', '[data-testid=tasks-counts]'],
    ['What happened heading', '[data-testid=today-who] > h3'], ['What happened 1', '[data-testid=what-happened] p >> nth=0'], ['What happened 2', '[data-testid=what-happened] p >> nth=1'], ['What happened 3', '[data-testid=what-happened] p >> nth=2'], ['Details fold', '[data-testid=today-who-more] > summary'], ['History row', '[data-testid=history-open]'],
    ['Tab 1', 'nav.tabs [data-tab=today] .lbl'], ['Tab 2', 'nav.tabs [data-tab=crops] .lbl'], ['Tab 3', 'nav.tabs [data-tab=parcels] .lbl'], ['Tab 4', 'nav.tabs [data-tab=orders] .lbl'], ['Tab 5', 'nav.tabs [data-tab=more] .lbl'],
  ] },
  orders: { go: async (p) => { await L.tab(p, 'orders'); await p.waitForTimeout(1400); }, items: [
    ['Board heading', '[data-testid=loads-panel] h2'], ['Board chip', '[data-testid=tomorrow-chip] >> nth=0'], ['Board ordered line', '[data-testid=tomorrow-ordered] >> nth=0'], ['Board supply line', '[data-testid=tomorrow-supply] >> nth=0'],
    ['Dispatch heading', '[data-testid=dispatch] h2'], ['Dispatch held mark', '[data-testid=dispatch-held] >> nth=0'], ['Dispatch client total', '[data-testid=dispatch-client-total] >> nth=0'], ['Dispatch copy button', '[data-testid=dispatch-copy]'],
    ['Store heading', '[data-testid=store-stock] h2'], ['Store age', '[data-testid=store-age] >> nth=0'], ['Store note', '[data-testid=store-stock] p >> nth=-1'], ['7-day number label', '[data-testid=today-cut7-big]'], ['Customers row', '[data-testid=open-customers]'],
  ] },
  more: { go: async (p) => { await L.tab(p, 'more'); await p.waitForTimeout(700); }, items: [
    ['More: register row', '[data-testid=open-register]'], ['More: stock row', '[data-testid=open-stock]'], ['More: worker view row', '[data-testid=open-worker-view]'], ['More: money row', '[data-testid=open-money]'],
  ] },
  harvest: { go: async (p) => { await L.tab(p, 'today'); await tid(p, 'today-counts').waitFor(); await tid(p, 'harvest-open').click(); await p.waitForTimeout(900); }, items: [
    ['Harvest form: title', 'main h1'], ['Harvest form: crates label', 'main label.field >> nth=0'], ['Harvest form: who cut', 'main h2 >> nth=2'], ['Harvest form: destination heading', 'main h2 >> nth=3'], ['Harvest form: to store', '[data-testid=harvest-dest-store]'], ['Harvest form: direct load', '[data-testid=harvest-dest-dispatch]'], ['Harvest form: held chip', '[data-testid=harvest-chip] >> nth=3'],
  ] },
  spray: { go: async (p) => { await p.goto(L.BASE + '/#/demo/today'); await p.reload(); await tid(p, 'today-counts').waitFor(); await tid(p, 'spray-open').click(); await p.waitForTimeout(900); }, items: [
    ['Spray form: start label', 'main label.field:has([data-testid=spray-start])'], ['Spray form: save', '[data-testid=spray-save]'], ['Spray form: save + another product', '[data-testid=spray-save-mix]'],
  ] },
  parcel: { go: async (p) => { await p.goto(L.BASE + '/#/demo/today'); await p.reload(); await L.tab(p, 'parcels'); await p.waitForTimeout(800); await tid(p, 'parcel-open').filter({ hasText: 'Πευκάκια' }).click(); await p.waitForTimeout(1200); }, items: [
    ['Parcel page: REI fact', '[data-testid=detail-rei]'], ['Parcel page: timeline spray event', '[data-testid=timeline-event] >> nth=0'], ['Parcel page: field-cut block heading', '[data-testid=parcel-cut] h2, [data-testid=parcel-cut] h3'],
  ] },
  history: { go: async (p) => { await p.goto(L.BASE + '/#/demo/today'); await p.reload(); await tid(p, 'today-counts').waitFor(); await tid(p, 'history-open').click(); await p.waitForTimeout(1200); }, items: [
    ['History: spray card (first)', 'main .card >> nth=0'],
  ] },
  cropsheet: { go: async (p) => { await p.goto(L.BASE + '/#/demo/orders'); await p.reload(); await p.waitForTimeout(1400); await tid(p, 'tomorrow-open').filter({ hasText: /Σπανάκι|Ispanak|Spinach/ }).click(); await p.waitForTimeout(900); }, items: [
    ['Board crop sheet: «loaded» button', '[data-testid=tomorrow-loaded] >> nth=0'], ['Board crop sheet: store gap line', '[data-testid=tomorrow-gap]'],
  ] },
  weather: { go: async (p) => { await p.goto(L.BASE + '/#/demo/today'); await p.reload(); await tid(p, 'today-counts').waitFor(); await tid(p, 'weather-open').click(); await p.waitForTimeout(800); }, items: [
    ['Weather sheet: table header', '.ds-sheet-body p >> nth=0'], ['Weather sheet: hourly note', '.ds-sheet-body p.ds-muted >> nth=-1'],
  ] },
  worker: { go: async (p) => { await p.goto(L.BASE + '/#/demo/today'); await p.reload(); await L.tab(p, 'more'); await tid(p, 'open-worker-view').click(); await tid(p, 'worker-app').waitFor(); await p.waitForTimeout(900); }, items: [
    ['Worker: today heading', '[data-testid=worker-app] h2 >> text=/./ >> nth=1'], ['Worker: done button', '[data-testid=job-done] >> nth=0'], ['Worker: not done button', '[data-testid=job-skip] >> nth=0'], ['Worker: tray 1', '[data-testid=worker-tab-jobs]'], ['Worker: tray 3', '[data-testid=worker-tab-observe]'], ['Worker: take free job', '[data-testid=worker-take] >> nth=0'],
  ] },
};
(async () => {
  const res = {};
  for (const [code, lc] of [['EL', 'el'], ['TR', 'tr'], ['EN', 'en']]) {
    const { browser, page, errors } = await L.open(); await L.loadSeason(page);
    await L.setLang(page, code); await page.waitForTimeout(500);
    for (const [g, def] of Object.entries(G)) {
      try { await def.go(page); } catch (e) { console.log('go fail', lc, g, e.message.split('\n')[0]); }
      for (const [label, sel] of def.items) {
        const loc = page.locator(sel).first();
        let v = ''; try { v = (await loc.innerText({ timeout: 2500 })).replace(/\s+/g, ' ').trim(); } catch { v = '(not found)'; }
        (res[g + '|' + label] ??= { screen: g, label })[lc] = v;
      }
    }
    if (errors.length) console.log(lc, 'ERR', errors);
    await browser.close();
  }
  fs.writeFileSync(path.join(L.EV, 'language-raw.json'), JSON.stringify(Object.values(res), null, 1));
  for (const r of Object.values(res)) console.log([r.screen, r.label, r.el, r.tr, r.en].join(' ¦ '));
})();
