// Builds evidence/today-inventory.md and today-inventory.json from the three measured runs.
const fs = require('fs'); const path = require('path');
const EV = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/evidence';
const runs = Object.fromEntries(['noon', 'morning', 'evening'].map((w) => [w, JSON.parse(fs.readFileSync(path.join(EV, `today-inventory-${w}.json`)))]));
fs.writeFileSync(path.join(EV, 'today-inventory.json'), JSON.stringify(runs, null, 1));
const n = runs.noon; const esc = (s) => String(s).replace(/\|/g, '\\|');
const L = [];
L.push('# Σήμερα (Today) inventory, owner, el, 375×812', '');
L.push(`Measured on the built app (main ${'bc05bca'}), season Demo («Φόρτωση επίδειξης σεζόν»), Chromium, viewport 375×812, deviceScaleFactor 2, locale el-GR, timezone Europe/Athens.`);
L.push(`Simulated clock: **${n.clock}** = Fri 20 Nov 2026, 12:30 Athens (the e2e TEST_NOW). Repeats at 07:00 and 18:00 Athens on the same day are compared below.`, '');
L.push('## Totals', '');
L.push(`- Total page height: **${n.pageHeight} px** (2,56 screen heights of 812 px) with both folds closed (the default). With «6 φυτεύσεις σε αναμονή…» open: ${n.folded[0].pageHeightOpen} px; with «Αναλυτικά (2)» open: ${n.folded[1].pageHeightOpen} px.`);
L.push(`- The bottom tab bar is fixed at y ${n.bottomBarTop}–812 of the viewport (57 px), so the first screen shows content from y 0 to ${n.bottomBarTop}. The round «+» (Γρήγορη προσθήκη) is fixed at viewport y 668–724, right side.`);
L.push(`- Rows listed: ${n.rows.length} visible rows (folds closed), of which ${n.rows.filter((r) => r.tappable).length} are tappable. Coverage check: no visible text on the page is outside the listed rows (\`uncoveredText\` = [] in the JSON).`);
const cls = {}; for (const r of n.rows) { if (r.fixed) continue; const c = (cls[r.class] ??= { rows: 0, inFirst: 0 }); c.rows++; if (/^yes|partly/.test(r.inFirst812)) c.inFirst++; }
L.push('', '| Class | Rows | Rows fully or partly in the first 812 px |', '|---|---|---|');
for (const [k, v] of Object.entries(cls)) L.push(`| ${k} | ${v.rows} | ${v.inFirst} |`);
L.push('', 'First 755 px (above the tab bar), vertical pixels covered by each class: other (title, demo ribbon, subtitle) 108 · weather 126 · safety 123 · records/admin 133 · harvest/cut 245 · orders/supply gap 0 · jobs 0. (The gaps between rows are not counted.)', '');
L.push('Classes: safety = PHI/REI/spray window/weather risk; orders/supply gap; jobs; harvest/cut; stock; weather; records/admin; backup/sync; other. No row of class stock or backup/sync is on Σήμερα in this state (no backup banner was shown).', '');
L.push('## Rows at 12:30 (folds closed), top to bottom', '');
L.push('y = top edge in page pixels (0 = top of the page); h = height. «In first 812»: yes = fully inside 0–812; «under the bottom bar» = inside 755–812 where the fixed tab bar covers it; partly = crosses 812; fixed = always on screen. «Opens» was measured by tapping the row on a fresh reload of Σήμερα.', '');
L.push('| # | y | h | Class | Row | Text (trimmed) | Tappable | Opens | In first 812 |', '|---|---|---|---|---|---|---|---|---|');
n.rows.forEach((r, i) => L.push(`| ${i + 1} | ${r.y} | ${r.h} | ${r.class} | ${esc(r.label)} | ${esc(r.text || r.aria)} | ${r.tappable ? 'yes' : 'no'} | ${esc(r.opens || '—')} | ${r.inFirst812} |`));
L.push('', 'Rows 1–2: the bell and share buttons sit in the title bar (their box starts 2 px above the page top). The bell has no visible text at 12:30 (aria-label «Ειδοποιήσεις»).', '');
L.push('## Inside the two folds (closed by default)', '');
for (const f of n.folded) {
  L.push(`### ${f.fold.includes('today-held') ? '«6 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» (safety)' : '«Αναλυτικά (2)» (records/admin)'} — page height when open: ${f.pageHeightOpen} px`, '');
  L.push('| y (fold open) | h | Tappable | Text |', '|---|---|---|---|');
  for (const r of f.rows) L.push(`| ${r.y} | ${r.h} | ${r.tappable ? 'yes' : 'no'} | ${esc(r.text)} |`);
  L.push('');
}
L.push('Each held/unknown row opens the wait sheet of that planting (sheet-wait; measured for the «Δείτε γιατί» route to Ρόκα · Ράχη). The number in each held row (5, 14, 2, 39) is the wait ring: days left.', '');
L.push('## Time of day: 07:00 and 18:00 compared with 12:30', '');
for (const w of ['morning', 'evening']) {
  const d = runs[w]; const diffs = [];
  d.rows.forEach((r, i) => { const a = n.rows[i]; if (!a || a.text !== r.text || a.y !== r.y || a.h !== r.h) diffs.push(`row ${i + 1} (${r.label}): 12:30 «${a ? a.text || a.aria : '—'}» → ${w === 'morning' ? '07:00' : '18:00'} «${r.text}»${a && a.y !== r.y ? ` (y ${a.y}→${r.y})` : ''}`); });
  const fd = []; d.folded.forEach((f, k) => f.rows.forEach((r, i) => { const a = n.folded[k]?.rows[i]; if (!a || a.text !== r.text) fd.push(`fold row «${a?.text}» → «${r.text}»`); }));
  L.push(`### ${w === 'morning' ? '07:00 (clock 2026-11-20T05:00:00Z)' : '18:00 (clock 2026-11-20T16:00:00Z)'} — page height ${d.pageHeight} px, ${d.rows.length} rows`, '');
  L.push(diffs.length || fd.length ? [...diffs, ...fd].map((x) => '- ' + x).join('\n') : '- Identical to 12:30 (same rows, same text, same positions).');
  L.push('');
}
L.push('Notes on the 07:00 run:', '- The loads line switches from «Για αύριο …» to «Για σήμερα …» before 12:00 (the documented 12:00 switch). The number is 48 in both cases because the Demo orders for Fri 20 and Sat 21 Nov are the same.', '- At 07:00 the bell shows «1» new: «Η εργασία ολοκληρώθηκε · Αζοξυστροβίνη 25% SC · 09:00», i.e. a job completed at 09:00, two hours after the simulated time (the season Demo places today\'s spray at 09:00 whatever the clock says; see bugs.md B6). The same spray appears in «Τι έγινε σήμερα» and the REI line at 07:00.', '- The wait-ring numbers in the held rows are one day higher at 07:00 (6, 15, 3, 40) because the waits end at 09:00.', '');
L.push('## Screenshots', '', '- shots/today-el-noon-first.png, shots/today-el-noon-full.png (12:30)', '- shots/today-el-morning-first.png, shots/today-el-morning-full.png (07:00)', '- shots/today-el-evening-first.png, shots/today-el-evening-full.png (18:00)', '- shots/today-held-open-*.png, shots/today-who-open-*.png (folds open)', '');
L.push('Script: scripts/today-inventory.cjs (`node today-inventory.cjs noon probe`, `… morning`, `… evening`).');
fs.writeFileSync(path.join(EV, 'today-inventory.md'), L.join('\n') + '\n');
console.log('ok', L.length);
