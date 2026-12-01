// Σήμερα inventory at 375x812, el, season Demo. Usage: node today-inventory.cjs <noon|morning|evening> [probe]
const fs = require('fs'); const path = require('path');
const L = require('./lib.cjs');
const which = process.argv[2] || 'noon'; const PROBE = process.argv.includes('probe');
const CLOCK = L.CLOCKS[which];
// Row selectors in document order (curated from the DOM outline of Today.tsx; a generic coverage check below lists any visible text that no row covers).
const ROWS = [
  ['h1.ds-appbar-title', 'Screen title'], ['[data-testid="bell"]', 'Bell'], ['[data-testid="share-open"]', 'Share button'],
  ['[data-testid="demo-banner"]', 'Demo ribbon'], ['p.ds-appbar-sub', 'Subtitle (brand · date · farm)'],
  ['[data-testid="install-open"]', 'Install card'], ['[data-testid="backup-banner"], .backup-banner', 'Backup banner'],
  ['[data-testid="weather-open"]', 'Weather title (opens sheet)'], ['[data-testid="wx-tile"]', 'Weather tile'], ['[data-testid="wx-day"]', 'Weather day'],
  ['[data-testid="rei-line"]', 'REI line'], ['[data-testid="urgent"] strong', 'Urgent line text'], ['[data-testid="urgent-action"]', 'Urgent action'],
  ['[data-testid="today-register"]', 'Spray register line'],
  ['[data-testid="spray-open"]', 'New spray button'], ['[data-testid="harvest-open"]', 'Record harvest button'],
  ['[data-testid="cut-head"] h2', 'Cut block heading'], ['[data-testid="cut-note"]', 'Cut block note'], ['[data-testid="num-cut"]', 'Cut count (big number)'],
  ['[data-testid="cut-today"] > [data-testid="cut"]', 'Cut row (free)'], ['[data-testid="today-held"]', 'Held/unknown group (fold)'],
  ['[data-testid="cut-held-group"] [data-testid="cut-source"]', 'Held group source note'], ['[data-testid="cut-held-group"] [data-testid="cut"]', 'Cut row (held/unknown, inside fold)'],
  ['[data-testid="cut-empty"]', 'Fields without planting'], ['[data-testid="tomorrow-noimport"]', 'Loads line (no import)'], ['[data-testid="loads-line"]', 'Loads line'],
  ['[data-testid="jobs-head"] h2', 'Jobs heading'], ['[data-testid="job-open"]', 'Assign job button'], ['[data-testid="jobs-none"]', 'No jobs line'],
  ['[data-testid="jobs-overdue"] h3', 'Overdue jobs heading'], ['[data-testid="jobs-overdue"] [data-testid="job-planned"]', 'Overdue job card'],
  ['[data-testid="jobs-today"] h3', 'Today jobs heading'], ['[data-testid="jobs-today"] [data-testid="job-planned"]', 'Today job card'],
  ['[data-testid="tasks-counts"]', 'Upcoming jobs row'],
  ['[data-testid="today-who"] > h3', 'What happened heading'], ['[data-testid="what-happened"] p', 'What happened sentence'], ['[data-testid="today-who-none"]', 'Nothing done line'],
  ['[data-testid="today-who-more"] > summary', 'Details fold (done today)'],
  ['[data-testid="history-open"]', 'Full history row'], ['[data-testid="quick-open"]', 'Quick add + (fixed)'],
];
function classify(sel, text, extra) {
  const s = sel; const tx = text;
  if (/rei-line|urgent|today-held|cut-held-group/.test(s)) return 'safety';
  if (/wx-|weather-open/.test(s)) return 'weather';
  if (/loads-line|tomorrow-noimport/.test(s)) return 'orders/supply gap';
  if (/jobs-|job-open|tasks-counts|job-planned/.test(s)) return 'jobs';
  if (/cut|harvest-open|num-cut/.test(s)) return 'harvest/cut';
  if (/today-register|spray-open|history-open|today-who-more/.test(s)) return 'records/admin';
  if (/backup/.test(s)) return 'backup/sync';
  if (/what-happened/.test(s)) { const id = extra && extra.sentence || ''; if (/cut|harvest/i.test(id) || /κοπή|κόπηκ/.test(tx)) return 'harvest/cut'; if (/late/i.test(id) || /Καθυστερ/.test(tx)) return 'jobs'; return 'records/admin'; }
  if (/today-who/.test(s)) return 'records/admin';
  return 'other';
}
(async () => {
  const { browser, page, errors } = await L.open({ clock: CLOCK, dsf: 2 });
  await L.loadSeason(page);
  await L.scrollTop(page); await page.waitForTimeout(600);
  const meta = await page.evaluate(() => ({ H: document.documentElement.scrollHeight, nav: document.querySelector('nav.tabs').getBoundingClientRect().toJSON(), date: document.querySelector('[data-testid="today-date"]')?.textContent, url: location.href }));
  await L.shot(page, `today-el-${which}-first.png`); await L.shot(page, `today-el-${which}-full.png`, true);
  const rows = await page.evaluate((ROWS) => {
    const out = []; const seen = new Set();
    for (const [sel, label] of ROWS) {
      const els = [...document.querySelectorAll(sel)];
      els.forEach((el, i) => {
        if (seen.has(el)) return; seen.add(el);
        const vis = el.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true });
        const r = el.getBoundingClientRect();
        const fixed = (() => { for (let e = el; e; e = e.parentElement) { if (getComputedStyle(e).position === 'fixed') return true; } return false; })();
        const tap = el.matches('button, summary, a, [role=button], input, select') ;
        const text = (el.innerText || el.getAttribute('aria-label') || '').replace(/\s+/g, ' ').trim();
        out.push({ sel, idx: i, label, visible: vis && r.height > 0, y: Math.round(r.top + (fixed ? 0 : scrollY)), h: Math.round(r.height), fixed, tappable: tap, aria: el.getAttribute('aria-label') || '', text, sentence: el.getAttribute('data-sentence') || '', state: el.getAttribute('data-state') || el.closest('[data-state]')?.getAttribute('data-state') || '' });
      });
    }
    return out;
  }, ROWS);
  // coverage: visible text nodes in main not inside any row element
  const uncovered = await page.evaluate((ROWS) => {
    const rowEls = ROWS.flatMap(([s]) => [...document.querySelectorAll(s)]);
    const w = document.createTreeWalker(document.querySelector('main'), NodeFilter.SHOW_TEXT); const miss = [];
    for (let n = w.nextNode(); n; n = w.nextNode()) { const t = n.textContent.trim(); if (!t) continue; const p = n.parentElement; if (!p.checkVisibility()) continue; if (rowEls.some((e) => e.contains(p))) continue; miss.push(t); }
    return miss;
  }, ROWS);
  const vis = rows.filter((r) => r.visible).sort((a, b) => a.y - b.y);
  for (const r of vis) { r.class = classify(r.sel, r.text, r); r.inFirst812 = r.fixed ? 'fixed (always on screen)' : r.y + r.h <= 812 ? (r.y + r.h <= meta.nav.top ? 'yes' : 'yes, under the bottom bar (y>=' + meta.nav.top + ')') : r.y < 812 ? 'partly' : 'no'; }
  const hidden = rows.filter((r) => !r.visible).map((r) => ({ label: r.label, sel: r.sel, idx: r.idx }));
  // the two folds, opened one at a time (closed by default): their rows with y measured while that fold is open
  const folded = [];
  for (const [sum, box] of [['[data-testid="today-held"]', '[data-testid="cut-held-group"]'], ['[data-testid="today-who-more"] > summary', '[data-testid="today-who-more"]']]) {
    if (await page.locator(sum).count() === 0) continue;
    await page.locator(sum).click(); await page.waitForTimeout(500);
    const inner = await page.evaluate(([box]) => [...document.querySelectorAll(box + ' > :not(summary)')].flatMap((e) => e.matches('div:not(.card)') ? [...e.children] : [e]).filter((e) => e.checkVisibility()).map((el) => { const r = el.getBoundingClientRect(); return { y: Math.round(r.top + scrollY), h: Math.round(r.height), tappable: el.matches('button, summary, a, [role=button]') || !!el.querySelector('button'), text: (el.innerText || '').replace(/\s+/g, ' ').trim(), testid: el.getAttribute('data-testid') || el.querySelector('[data-testid]')?.getAttribute('data-testid') || '', state: el.getAttribute('data-state') || '' }; }), [box]);
    const H = await page.evaluate(() => document.documentElement.scrollHeight);
    folded.push({ fold: sum, pageHeightOpen: H, rows: inner });
    await page.locator(sum).click(); await page.waitForTimeout(400);
  }
  // probe: what each tappable row opens
  if (PROBE) {
    for (const r of vis.filter((x) => x.tappable)) {
      await page.goto(L.BASE + '/#/demo/today'); await page.reload(); await page.getByTestId('today-counts').waitFor(); await page.waitForTimeout(900);
      const loc = page.locator(r.sel).nth(r.idx);
      const before = await page.evaluate(() => ({ hash: location.hash, h1: document.querySelector('main h1')?.textContent?.trim(), H: document.documentElement.scrollHeight }));
      try { await loc.click({ timeout: 4000 }); } catch (e) { r.opens = 'click failed: ' + e.message.split('\n')[0]; continue; }
      await page.waitForTimeout(900);
      const after = await page.evaluate(() => {
        const sh = [...document.querySelectorAll('[data-testid^="sheet-"]')].find((e) => e.checkVisibility() && e.getAttribute('data-testid') !== 'sheet-close' && e.getAttribute('data-testid') !== 'sheet-group');
        const dlg = [...document.querySelectorAll('[role=dialog], dialog[open]')].find((e) => e.checkVisibility());
        const head = sh?.querySelector('h1,h2')?.textContent?.trim() || dlg?.querySelector('h1,h2')?.textContent?.trim() || '';
        return { hash: location.hash, h1: document.querySelector('main h1')?.textContent?.trim(), sheet: sh?.getAttribute('data-testid') || (dlg ? 'dialog' : ''), head, H: document.documentElement.scrollHeight, forms: [...document.querySelectorAll('main form, main [data-testid$="-form"]')].length };
      });
      if (after.sheet) r.opens = `sheet «${after.head}» (${after.sheet}, ${after.hash})`;
      else if (after.hash !== before.hash || after.h1 !== before.h1) r.opens = `screen «${after.h1}» (${after.hash})`;
      else if (after.H !== before.H) r.opens = `expands in place (page height ${before.H} → ${after.H})`;
      else r.opens = 'no visible change';
    }
  }
  const out = { which, clock: CLOCK, athens: meta.date, viewport: '375x812', dsf: 2, pageHeight: meta.H, bottomBarTop: meta.nav.top, url: meta.url, rows: vis, hiddenRows: hidden, folded, uncoveredText: uncovered, errors };
  fs.writeFileSync(path.join(L.EV, `today-inventory-${which}.json`), JSON.stringify(out, null, 1));
  console.log(JSON.stringify({ which, H: meta.H, n: vis.length, uncovered, errors }));
  await browser.close();
})();
