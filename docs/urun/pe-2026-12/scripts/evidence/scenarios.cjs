// Executes O1-O11 and W1-W3 on the season Demo (el, 375x812, @1x, clock 2026-11-20T10:30Z = Fri 20 Nov 12:30 Athens). One fresh browser context per scenario.
// Usage: node scenarios.cjs [ID ...]   (no ID = all)
const fs = require('fs'); const path = require('path');
const L = require('./lib.cjs'); const { Run } = require('./run.cjs');
const tid = (page, id) => page.getByTestId(id);
const sheet = (page) => page.locator('.ds-sheet').last();
const OUT = path.join(L.EV, 'scenarios-raw');
fs.mkdirSync(OUT, { recursive: true });

async function ownerStart(page) { await L.loadSeason(page); await L.scrollTop(page); await page.waitForTimeout(500); }
async function workerStart(page) {
  await L.loadSeason(page); await L.tab(page, 'more'); await tid(page, 'open-worker-view').click(); await tid(page, 'worker-app').waitFor();
  await page.waitForTimeout(800);
  const ack = tid(page, 'worker-data-ack'); if (await ack.count()) { await ack.click(); await page.waitForTimeout(500); }
  await L.scrollTop(page); await page.waitForTimeout(400);
}

const S = {
  // ---------------- owner ----------------
  'O1-A': ['Is anything dangerous today? (REI, PHI, spray window) - route: Σήμερα top block + the «Κοπή σήμερα» sheet', ownerStart, async (r, page) => {
    for (const [i, x] of (await tid(page, 'rei-line').all()).entries()) r.fact('REI line ' + (i + 1) + ': ' + await r.see(x, 'REI line'));
    r.fact('Urgent line: ' + await r.see(tid(page, 'urgent'), 'urgent line'));
    r.fact('Weather tiles: ' + await r.see(tid(page, 'wx-now-line'), 'weather tiles'));
    await r.tap(tid(page, 'num-cut'), '«5 φυτεύσεις» (Για κοπή σήμερα)');
    const groups = sheet(page).locator('[data-testid="sheet-group"]');
    for (const g of await groups.all()) {
      const head = (await g.locator('h3').innerText()).trim(); if (head === 'Χωρίς αναμονή') continue;
      for (const row of await g.locator('.ds-row').all()) r.fact(`Cut sheet, ${head}: ` + await r.see(row, head + ' row'));
    }
    r.fact('Spray-window status: no status, verdict or threshold line exists on Σήμερα or in the «Κοπή σήμερα» sheet (only the raw weather tiles above).');
    return [ 'partly', 'REI and PHI lists reached; no spray-window status exists anywhere on this route (thresholds are unsigned; only raw wind/gust/rain numbers are shown).' ];
  }],
  'O1-B': ['Is anything dangerous today? - route: Σήμερα top block + the «σε αναμονή» fold on Σήμερα', ownerStart, async (r, page) => {
    for (const x of await tid(page, 'rei-line').all()) r.fact('REI: ' + await r.see(x, 'REI line'));
    r.fact('Urgent: ' + await r.see(tid(page, 'urgent'), 'urgent line'));
    await r.see(tid(page, 'wx-now-line'), 'weather tiles');
    await r.tap(tid(page, 'today-held'), '«6 φυτεύσεις σε αναμονή…» fold');
    for (const row of await page.locator('[data-testid="cut-held-group"] [data-testid="cut"]').all()) r.fact('Held row: ' + await r.see(row, 'held row'));
    return ['partly', 'Same as O1-A: no spray-window status exists.'];
  }],
  'O2': ['Which orders for today/tomorrow cannot be covered, by how many crates, per client', ownerStart, async (r, page) => {
    await r.tap(page.locator('nav.tabs [data-tab="orders"]'), 'tab Παραγγελίες', { wait: 1200 });
    r.fact('Board heading: ' + await r.see(page.locator('[data-testid="loads-panel"] h2'), 'board heading'));
    for (const row of await tid(page, 'tomorrow-row').all()) r.fact('Per-crop: ' + await r.see(row, 'board row'));
    r.fact('Dispatch (default day): ' + await r.see(tid(page, 'dispatch-date'), 'dispatch date'));
    for (const c of await tid(page, 'dispatch-client').all()) r.fact('Client (today): ' + await r.see(c, 'client card'));
    await r.tap(tid(page, 'dispatch-tomorrow'), 'Αύριο (dispatch day)', { choice: true });
    r.fact('Dispatch day now: ' + await r.see(tid(page, 'dispatch-date'), 'dispatch date'));
    for (const c of await tid(page, 'dispatch-client').all()) r.fact('Client (tomorrow): ' + await r.see(c, 'client card'));
    const perClientGap = await page.locator('[data-testid="dispatch"]').innerText();
    r.fact('Any shortfall word in the per-client list: ' + (/Λείπ/.test(perClientGap) ? 'yes' : 'no («Λείπ…» does not occur in the dispatch section)'));
    return ['partly', 'The shortfall is given PER CROP for one day only (tomorrow after 12:00, today before 12:00); the per-client list gives quantities and a «σε αναμονή» mark but no shortfall per client. Today\'s per-crop shortfall is not shown after 12:00.'];
  }],
  'O3-A': ['Can I cut Σπανάκι in Πευκάκια (PHI hold) / Σπανάκι in Μεγάλος Κάμπος (free) today? - route: «Κοπή σήμερα» sheet', ownerStart, async (r, page) => {
    await r.tap(tid(page, 'num-cut'), '«5 φυτεύσεις»');
    const row = (parcel, group) => sheet(page).locator('[data-testid="sheet-group"]', { has: page.locator('h3', { hasText: group }) }).locator('.ds-row', { hasText: 'Σπανάκι' }).filter({ hasText: parcel });
    r.fact('Free: ' + await r.see(row('Μεγάλος Κάμπος', 'Χωρίς αναμονή'), 'Σπανάκι Μεγάλος Κάμπος'));
    r.fact('Held: ' + await r.see(row('Πευκάκια', 'Σε αναμονή'), 'Σπανάκι Πευκάκια'));
    return ['yes', ''];
  }],
  'O3-B': ['Same question - route: rows on Σήμερα (free row in the list, held row inside the fold)', ownerStart, async (r, page) => {
    r.fact('Free: ' + await r.see(page.locator('[data-testid="cut-today"] > [data-testid="cut"]', { hasText: 'Μεγάλος Κάμπος' }).filter({ hasText: 'Σπανάκι' }), 'Σπανάκι Μεγάλος Κάμπος row'));
    await r.tap(tid(page, 'today-held'), 'fold «6 φυτεύσεις σε αναμονή…»');
    r.fact('Held: ' + await r.see(page.locator('[data-testid="cut-held-group"] [data-testid="cut"]', { hasText: 'Πευκάκια' }).filter({ hasText: 'Σπανάκι' }), 'Σπανάκι Πευκάκια row'));
    return ['yes', ''];
  }],
  'O4': ['Record a harvest: 12 crates of Σπανάκι from Μεγάλος Κάμπος, cut by Νίκος, to the store', ownerStart, async (r, page) => {
    await r.tap(tid(page, 'harvest-open'), 'Καταγραφή συγκομιδής', { wait: 900 });
    const chip = page.locator('div', { has: page.locator('h3', { hasText: /^Μεγάλος Κάμπος$/ }) }).getByTestId('harvest-chip').filter({ hasText: /^\s*Σπανάκι\s*$/ });
    await r.tap(chip.first(), 'chip Σπανάκι (Μεγάλος Κάμπος)', { choice: true });
    await r.type(tid(page, 'harvest-crates'), '12', 'Κλούβες');
    await r.tap(tid(page, 'harvest-cutby-option').filter({ hasText: 'Νίκος' }), 'Ποιος έκοψε: Νίκος', { choice: true });
    await r.tap(tid(page, 'harvest-dest-store'), 'Πού πήγαν: Αποθήκη', { choice: true });
    r.fact('Date/time field pre-filled: ' + await page.locator('main input[type="datetime-local"]').inputValue());
    await r.tap(page.locator('main button', { hasText: /^Καταγραφή$/ }), 'Καταγραφή (save)', { wait: 1000 });
    const v = await r.check(tid(page, 'harvest-saved'), 'Confirmation after save');
    await r.check(tid(page, 'harvest-saved-where'), 'Where-saved line');
    r.fact('Screen after save: ' + await r.here() + ', scrollY=' + await page.evaluate(() => Math.round(scrollY)));
    return v ? ['yes', ''] : ['no', 'no confirmation shown'];
  }],
  'O5': ['Create a job for tomorrow (weeding Λάκκα) and assign it to Νίκος', ownerStart, async (r, page) => {
    await r.tap(tid(page, 'job-open'), '+ Ανάθεση', { wait: 900 });
    const heads = (await page.locator('main h2').allInnerTexts()).map((s) => s.trim());
    r.fact('Job form sections: ' + heads.join(' | '));
    r.fact('A job-kind choice (weeding/other) on the form: ' + ((await page.locator('main').innerText()).match(/Βοτάνισμα|Είδος εργασίας/) ? 'present' : 'absent: the form is for a spray only (plantings, product, dose, unit)'));
    return ['no', 'The job form («+ Ανάθεση», also «+» → «Εργασία για αύριο») plans a SPRAY only: plantings, product, worker, date, dose, unit. There is no job kind such as weeding. See O5-note for the closest substitute and O5-spray for a spray job.'];
  }],
  'O5-note': ['Closest substitute for O5: a note for tomorrow «Βοτάνισμα Λάκκα - Νίκος» in the «Εργασίες» sheet', ownerStart, async (r, page) => {
    await r.tap(tid(page, 'tasks-counts'), '«Αύριο 2 · Αργότερα 2» (Εργασίες sheet)', { wait: 900 });
    await r.type(tid(page, 'note-text'), 'Βοτάνισμα Λάκκα - Νίκος', 'Τι να γίνει αύριο;');
    await r.tap(tid(page, 'note-add'), 'Σημείωση για αύριο (add)', { wait: 900 });
    const note = sheet(page).getByTestId('note').filter({ hasText: 'Βοτάνισμα' });
    const saved = await note.count();
    if (saved) await r.check(note, 'Saved note');
    r.fact('The note has no worker field and no parcel field; the worker\'s name exists only inside the free text.');
    return [saved ? 'partly' : 'no', 'No job kind other than spraying can be created (the job form has no kind choice and requires product, dose and unit). Substitute executed: a free-text note for tomorrow, which is not assigned to anyone.'];
  }],
  'O5-spray': ['Plan a SPRAY job for tomorrow for Νίκος via «+» → «Εργασία για αύριο» (dose left empty: never typed)', ownerStart, async (r, page) => {
    await r.tap(tid(page, 'quick-open'), 'floating «+»', { wait: 700 });
    await r.tap(sheet(page).getByText('Εργασία για αύριο'), '«Εργασία για αύριο»', { wait: 900 });
    await r.tap(page.locator('main .seg button', { hasText: 'Μαϊντανός · Λάκκα' }), 'planting Μαϊντανός · Λάκκα', { choice: true });
    await r.tap(page.locator('main .seg button', { hasText: 'Υδροξείδιο του χαλκού' }), 'product Υδροξείδιο του χαλκού 35% WG', { choice: true });
    if (await tid(page, 'job-label').count()) r.fact('Label card: ' + await r.see(tid(page, 'job-label'), 'label card'));
    await r.tap(page.locator('main .seg button', { hasText: /^Νίκος$/ }), 'worker Νίκος', { choice: true });
    r.fact('Date pre-filled: ' + await page.locator('main input[type="date"]').inputValue());
    if (await tid(page, 'job-label-dose').count()) r.fact('Label dose line: ' + await r.see(tid(page, 'job-label-dose'), 'label dose line'));
    r.fact('Dose field left empty on purpose (label data is never typed by this test).');
    await r.tap(tid(page, 'job-save'), 'Ανάθεση (save)', { wait: 700 });
    const err = await page.getByRole('alert').allInnerTexts();
    r.fact('After save: ' + (err.join(' | ') || 'no message'));
    return ['no', 'Stopped at the dose: the job cannot be saved without a dose and unit (' + (err.join(' | ') || '?') + ').'];
  }],
  'O6': ['Fill a spray record up to the point where it could be saved (Σπανάκι · Μεγάλος Κάμπος, Υδροξείδιο του χαλκού 35% WG, Νίκος)', ownerStart, async (r, page) => {
    await r.tap(tid(page, 'spray-open'), 'Νέος ψεκασμός', { wait: 900 });
    await r.tap(page.locator('main .spray-choices button', { hasText: 'Σπανάκι · Μεγάλος Κάμπος' }), 'planting Σπανάκι · Μεγάλος Κάμπος', { choice: true });
    await r.tap(page.locator('main .seg button', { hasText: 'Υδροξείδιο του χαλκού' }), 'product Υδροξείδιο του χαλκού 35% WG', { choice: true });
    if (await tid(page, 'spray-label').count()) r.fact('Label card: ' + await r.see(tid(page, 'spray-label'), 'label card'));
    await r.tap(page.locator('main .seg button', { hasText: /^Νίκος$/ }), 'Ποιος ψέκασε: Νίκος', { choice: true });
    await r.tap(page.locator('main button', { hasText: 'πριν από 1 ώρα' }), 'start: «πριν από 1 ώρα»', { choice: true });
    r.fact('Start now: ' + await tid(page, 'spray-start').inputValue() + ' · end pre-filled: ' + await tid(page, 'spray-time').inputValue().catch(() => '?'));
    if (await tid(page, 'spray-label-dose').count()) r.fact('Label dose line: ' + await r.see(tid(page, 'spray-label-dose'), 'label dose line'));
    const same = tid(page, 'spray-dose-same');
    if (await same.count()) { await r.tap(same, '«Ίδια με την ετικέτα» (copies the stored label dose; nothing typed)'); r.fact('Dose after the copy button: ' + await tid(page, 'spray-dose').inputValue()); }
    else r.fact('No «same as label» button: a dose would have to be typed (not done).');
    const unitOn = await page.locator('main .seg button[aria-pressed="true"]').allInnerTexts(); r.fact('Pressed choices now: ' + unitOn.join(' | '));
    const qty = tid(page, 'spray-qty');
    if (await qty.count()) {
      const unk = tid(page, 'spray-qty-unknown');
      r.fact('Quantity-used field present; lot area text: ' + (await page.locator('main').innerText()).match(/Παρτίδα[^\n]*/)?.[0]);
      if (await unk.count()) await r.tap(unk, '«quantity unknown» option (no amount invented)', { choice: true });
    }
    const save = tid(page, 'spray-save');
    await r.reveal(save, 'reach save');
    r.fact('Save button: «' + (await save.innerText()).trim() + '», enabled=' + await save.isEnabled() + ' (NOT pressed)');
    return ['yes (save not pressed)', 'Reached the save button with every required field visibly filled; save was not pressed by design, so validation of the last step was not exercised.'];
  }],
  'O6-unsigned': ['Spray record with a product whose label use for the crop is NOT signed (Ρόκα · Ράχη + Δελταμεθρίνη 2,5% EC)', ownerStart, async (r, page) => {
    await r.tap(tid(page, 'spray-open'), 'Νέος ψεκασμός', { wait: 900 });
    await r.tap(page.locator('main .spray-choices button', { hasText: 'Ρόκα · Ράχη' }), 'planting Ρόκα · Ράχη', { choice: true });
    await r.tap(page.locator('main .seg button', { hasText: 'Δελταμεθρίνη' }), 'product Δελταμεθρίνη 2,5% EC', { choice: true });
    if (await tid(page, 'spray-label').count()) r.fact('Label card: ' + await r.see(tid(page, 'spray-label'), 'label card'));
    r.fact('«Ίδια με την ετικέτα» button present: ' + (await tid(page, 'spray-dose-same').count() > 0));
    r.fact('Visible alerts/badges: ' + (await page.locator('main .badge, main [role="alert"]').allInnerTexts()).map((s) => s.trim()).filter(Boolean).join(' | '));
    return ['stopped', 'A dose would have to be typed by hand; not done, by rule.'];
  }],
  'O6-incomplete': ['Spray record with a product whose label data is incomplete (Πράσο · Ανατολικό + Σπινοσάντ 48% SC)', ownerStart, async (r, page) => {
    await r.tap(tid(page, 'spray-open'), 'Νέος ψεκασμός', { wait: 900 });
    await r.tap(page.locator('main .spray-choices button', { hasText: 'Πράσο · Ανατολικό' }), 'planting Πράσο · Ανατολικό', { choice: true });
    await r.tap(page.locator('main .seg button', { hasText: 'Σπινοσάντ' }), 'product Σπινοσάντ 48% SC', { choice: true });
    if (await tid(page, 'spray-label').count()) r.fact('Label card: ' + await r.see(tid(page, 'spray-label'), 'label card'));
    r.fact('«Ίδια με την ετικέτα» button present: ' + (await tid(page, 'spray-dose-same').count() > 0));
    r.fact('Visible alerts/badges: ' + (await page.locator('main .badge, main [role="alert"]').allInnerTexts()).map((s) => s.trim()).filter(Boolean).join(' | '));
    return ['stopped', 'Dose would have to be typed by hand (no label dose to copy); not done, by rule.'];
  }],
  'O7': ['Add an order: a client wants 10 crates of spinach tomorrow (Πελάτης Α)', ownerStart, async (r, page) => {
    await r.tap(page.locator('nav.tabs [data-tab="orders"]'), 'tab Παραγγελίες', { wait: 1200 });
    await r.tap(tid(page, 'open-customers'), 'Πελάτες', { wait: 800 });
    await r.tap(tid(page, 'customer').filter({ hasText: 'Πελάτης Α' }), 'Πελάτης Α', { choice: true, wait: 800 });
    r.fact('Crop chips offered: ' + await page.locator('main [data-testid^="order-crop-"]').count());
    await r.tap(tid(page, 'order-crop-spinach'), 'crop Σπανάκι', { choice: true });
    await r.type(tid(page, 'order-crates'), '10', 'Κλούβες');
    r.fact('Day pre-filled: ' + await tid(page, 'order-day').inputValue());
    await r.tap(tid(page, 'order-save'), 'Αποθήκευση', { wait: 900 });
    const ok = !!(await r.check(tid(page, 'order-saved'), 'Confirmation after save'));
    r.fact('Order list on the page after save: ' + (await tid(page, 'customer-order').allInnerTexts()).slice(0, 3).join(' | '));
    return ok ? ['yes', ''] : ['no', 'no confirmation'];
  }],
  'O8': ['What leaves TODAY for each client, is it ready, and mark one load as loaded (clock 07:00, before the 12:00 switch)', ownerStart, async (r, page) => {
    await r.tap(page.locator('nav.tabs [data-tab="orders"]'), 'tab Παραγγελίες', { wait: 1200 });
    r.fact('Board heading: ' + await r.see(page.locator('[data-testid="loads-panel"] h2'), 'board heading'));
    r.fact('Dispatch day: ' + await r.see(tid(page, 'dispatch-date'), 'dispatch date'));
    for (const c of await tid(page, 'dispatch-client').all()) r.fact('Client: ' + await r.see(c, 'client card'));
    r.fact('Buttons in the dispatch section: ' + (await page.locator('[data-testid="dispatch"] button').allInnerTexts()).map((x) => '«' + x.trim() + '»').join(' '));
    const storeBefore = (await tid(page, 'store-row').filter({ hasText: 'Σπανάκι' }).innerText()).replace(/\s+/g, ' ');
    await r.tap(tid(page, 'tomorrow-open').filter({ hasText: 'Σπανάκι' }), 'board crop «Σπανάκι»', { choice: true, wait: 900 });
    r.fact('Crop sheet: ' + (await sheet(page).locator('.ds-sheet-body').innerText()).replace(/\n+/g, ' / '));
    const btn = sheet(page).getByTestId('tomorrow-loaded').first();
    await r.tap(btn, '«Φορτώθηκε» for the first client', { wait: 700 });
    r.fact('Button now: «' + (await btn.innerText()).trim() + '»');
    await r.tap(tid(page, 'sheet-close'), 'close sheet', { wait: 700 });
    const storeAfter = (await tid(page, 'store-row').filter({ hasText: 'Σπανάκι' }).innerText()).replace(/\s+/g, ' ');
    r.fact(`Store row Σπανάκι before: «${storeBefore}» · after: «${storeAfter}»`);
    r.fact('Dispatch card of that client after marking: ' + (await tid(page, 'dispatch-client').first().innerText()).replace(/\s+/g, ' '));
    return ['partly', 'A load can be marked «Φορτώθηκε» per client AND per crop, only from the crop sheet of the board (one crop at a time); the per-client dispatch list has no such action and no ready/not-ready state; there is no «delivered» state.'];
  }, 'morning'],
  'O8-noon': ['Same at 12:30: what leaves TODAY per client, and can today\'s load be marked?', ownerStart, async (r, page) => {
    await r.tap(page.locator('nav.tabs [data-tab="orders"]'), 'tab Παραγγελίες', { wait: 1200 });
    r.fact('Board heading: ' + await r.see(page.locator('[data-testid="loads-panel"] h2'), 'board heading'));
    r.fact('Dispatch day: ' + await r.see(tid(page, 'dispatch-date'), 'dispatch date'));
    for (const c of await tid(page, 'dispatch-client').all()) r.fact('Client: ' + await r.see(c, 'client card'));
    await r.tap(tid(page, 'tomorrow-open').filter({ hasText: 'Σπανάκι' }), 'board crop «Σπανάκι»', { choice: true, wait: 900 });
    r.fact('Crop sheet (which day?): ' + (await sheet(page).locator('.ds-sheet-body').innerText()).replace(/\n+/g, ' / '));
    return ['partly', 'After 12:00 the board and its crop sheets are for TOMORROW; today\'s loads are only in the per-client dispatch list, which has no «Φορτώθηκε» action.'];
  }],
  'O9': ['How many crates of each crop are in store now, and how old', ownerStart, async (r, page) => {
    await r.tap(page.locator('nav.tabs [data-tab="orders"]'), 'tab Παραγγελίες', { wait: 1200 });
    for (const row of await tid(page, 'store-row').all()) r.fact('Store: ' + await r.see(row, 'store row'));
    r.fact('Store notes: ' + await r.see(tid(page, 'store-stock').locator('p').last(), 'store note'));
    return ['yes', ''];
  }],
  'O10': ['What was sprayed on parcel Πευκάκια in the last 30 days', ownerStart, async (r, page) => {
    await r.tap(page.locator('nav.tabs [data-tab="parcels"]'), 'tab Χωράφια', { wait: 1000 });
    await r.tap(tid(page, 'parcel-open').filter({ hasText: 'Πευκάκια' }), 'parcel Πευκάκια', { choice: true, wait: 1200 });
    const ev = tid(page, 'timeline-event');
    const n = await ev.count(); r.fact('Timeline events shown: ' + n);
    for (const e of await ev.all()) { const tx = (await e.innerText()).replace(/\s+/g, ' '); if (/Ψεκασμός/.test(tx)) r.fact('Spray event: ' + await r.see(e, 'timeline spray event')); }
    const last = ev.last(); r.fact('Oldest event shown: ' + await r.see(last, 'oldest event (to be sure nothing older inside 30 days is cut)'));
    return ['yes', ''];
  }],
  'O11': ['Can I spray this afternoon? (wind / gust / rain, what the app shows)', ownerStart, async (r, page) => {
    r.fact('Σήμερα tiles: ' + await r.see(tid(page, 'wx-now-line'), 'weather tiles'));
    await r.tap(tid(page, 'weather-open'), 'weather card', { wait: 900 });
    for (const h of ['15:00', '18:00']) {
      await r.tap(sheet(page).locator('button', { hasText: h }), 'hour ' + h, { choice: true, wait: 600 });
      const box = sheet(page).locator('.ds-sheet-body');
      const detail = (await box.innerText()).split(h)[1]?.split(/\n(18:00|21:00)\n/)[0] ?? '';
      r.fact(`Hour ${h}: ` + detail.replace(/\s+/g, ' ').trim());
      await r.see(sheet(page).locator('button', { hasText: h }), 'hour ' + h + ' detail');
    }
    const all = await sheet(page).innerText();
    r.fact('Verdict words in the sheet (κατάλληλ/ακατάλληλ/μην ψεκάσετε/ok): ' + ((all.match(/κατάλληλ|ακατάλληλ|μην ψεκ|Μπορείτε να ψεκάσετε/gi) || []).join(', ') || 'none'));
    r.fact('Source/issue lines: ' + (all.match(/Πηγή\s*\n[^\n]*/)?.[0] ?? '').replace(/\n/g, ': ') + ' · ' + (all.match(/Εκδόθηκε\s*\n[^\n]*/)?.[0] ?? '').replace(/\n/g, ': '));
    return ['yes (information only)', 'The app shows numbers; it gives no verdict (correct while thresholds are unsigned).'];
  }],
  // ---------------- worker ----------------
  'W1': ['Worker (Νίκος): see own jobs today and mark one done', workerStart, async (r, page) => {
    for (const j of await tid(page, 'worker-job').all()) r.fact('Job card: ' + await r.see(j, 'job card'));
    const rec = tid(page, 'rec-today'); if (await rec.count()) r.fact('Recurring today: ' + await r.see(rec, 'recurring today'));
    await r.tap(tid(page, 'job-done').first(), '✓ Έγινε', { wait: 700 });
    const start = tid(page, 'worker-start');
    if (await start.count()) {
      r.fact('Start field value before: «' + await start.inputValue() + '» · end field: «' + await tid(page, 'worker-time').inputValue() + '»');
      const end = await tid(page, 'worker-time').inputValue();
      const st = new Date(Date.parse(end + ':00Z') - 3600_000).toISOString().slice(0, 16);
      await r.pick(start, st, 'Έναρξη ψεκασμού (picker)');
    }
    await r.tap(tid(page, 'job-confirm'), 'confirm', { wait: 800 });
    r.fact('Toast right after confirm: ' + (await page.locator('.toast').allInnerTexts()).map((x) => x.replace(/\s+/g, ' ')).join(' | '));
    r.fact('Job still listed under today right after confirm: ' + (await tid(page, 'job-done').count() > 0));
    await page.waitForTimeout(11500);    // the app holds the action 10 s (undo) before writing it; this wait is NOT in the wall time
    const fin = await tid(page, 'worker-finished').allInnerTexts();
    r.fact('«Έχουν γίνει» after the 10 s hold: ' + fin.map((x) => x.replace(/\s+/g, ' ')).join(' | '));
    return [/Bacillus thuringiensis/.test(fin[0] || '') ? 'yes' : 'no', ''];
  }],
  'W2': ['Worker (Νίκος): record a harvest of 12 crates of Σπανάκι (Μεγάλος Κάμπος) to the store', workerStart, async (r, page) => {
    await r.tap(tid(page, 'worker-tab-harvest'), 'tab Συγκομιδή', { wait: 800 });
    const chip = page.locator('div', { has: page.locator('h3', { hasText: /^Μεγάλος Κάμπος$/ }) }).getByTestId('harvest-chip').filter({ hasText: /^\s*Σπανάκι\s*$/ });
    await r.tap(chip.first(), 'chip Σπανάκι', { choice: true });
    await r.tap(tid(page, 'harvest-more10'), '+10'); await r.tap(tid(page, 'harvest-more'), '+'); await r.tap(tid(page, 'harvest-more'), '+');
    r.fact('Counter shows: ' + await tid(page, 'harvest-count').innerText());
    await r.tap(tid(page, 'harvest-dest-store'), 'Αποθήκη', { choice: true });
    await r.tap(page.locator('[data-testid="worker-app"] button', { hasText: /^Καταγραφή$/ }), 'Καταγραφή (save)', { wait: 1000 });
    const ok = !!(await r.check(tid(page, 'harvest-saved-line'), 'Confirmation after save'));
    return ok ? ['yes', ''] : ['no', 'no confirmation seen'];
  }],
  'W3': ['Worker: is parcel Πευκάκια safe to enter? and Λάκκα?', workerStart, async (r, page) => {
    const lines = page.locator('[data-testid="worker-app"] .badge.blocked, [data-testid="worker-app"] [data-testid="rei-line"]');
    const n = await lines.count(); r.fact('REI/blocked lines on the worker jobs screen: ' + n);
    for (const l of await lines.all()) r.fact('Line: ' + await r.see(l, 'REI line'));
    r.fact('Λάκκα: no line names it, so the screen says nothing about it (safe is shown only as the absence of a line).');
    return ['yes', ''];
  }],
};

(async () => {
  const want = process.argv.slice(2); const ids = want.length ? want : Object.keys(S);
  for (const id of ids) {
    const [title, start, body, clockName] = S[id];
    const { browser, page, errors } = await L.open({ dsf: 1, clock: L.CLOCKS[clockName || 'noon'] });
    let res;
    try {
      await start(page);
      const r = new Run(page, id, title); await r.here();
      try { const [done, blocker] = await body(r, page); res = r.result(done, blocker); }
      catch (e) { res = r.result('no (script error)', e.message.split('\n')[0]); }
      await L.shot(page, `scenario-${id}-end.png`);
    } catch (e) { res = { id, title, completed: 'setup failed', blocker: e.message.split('\n')[0] }; }
    res.errors = errors; res.clock = L.CLOCKS[clockName || 'noon'];
    fs.writeFileSync(path.join(OUT, id + '.json'), JSON.stringify(res, null, 1));
    console.log(id, res.completed, 'taps', res.taps, 'chars', res.chars, 'choices', res.choices, 'scrolls', res.scrollCount, res.scrollPx, 'wall', res.wallMs, 'klm', res.klmTotal, res.blocker ? '| ' + res.blocker.slice(0, 120) : '', errors.length ? 'ERR ' + errors.join(';') : '');
    await browser.close();
  }
})();
