// Builds evidence/language-samples.md from language-raw.json (strings collected by lang.cjs) and the flags below.
const fs = require('fs'); const path = require('path');
const EV = '/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/pe/evidence';
const raw = JSON.parse(fs.readFileSync(path.join(EV, 'language-raw.json')));
const DROP = new Set(['Screen title', 'Weather tile: temperature', 'Dispatch client total', 'Customers row', 'Harvest form: title', 'Weather sheet: table header', 'Harvest form: crates label']);
// W wordy · J jargon/technical · U unclear action · I inconsistent term · M mixed language · T wrong/odd translation · X untranslated · — none
const F = {
  'Demo ribbon': '—', 'Subtitle': 'M (tr, en)', 'Weather tile: wind': '—', 'Weather tile: rain': '—',
  'REI line': 'J; I (→ parcel timeline, history card); M (tr, en)', 'Urgent line': 'I (→ held fold row «Λείπει αναμονή»); M (tr, en)', 'Urgent action': '—',
  'Spray-register line': 'I (→ Άλλα row «(προσχέδιο)»)', 'Spray button': 'U; I (→ spray save)', 'Harvest button': 'I (→ cut block heading, last-cut line)',
  'Cut block heading': 'I (→ harvest button); T (tr)', 'Cut block note': 'T (tr)', 'Cut count': 'I (→ held chip «φυτείες» on the harvest form)', 'Cut row status chip': 'I (→ «Χωρίς αναμονή» in the cut sheet and Φυτά tab)',
  'Cut row last-cut line': 'I (tr: «hasat» here, «kesim» in What happened)', 'Held fold': 'W', 'Field without planting': 'M (tr, en)', 'Loads line': 'I (en: «missing» here, «short» on the board chip)',
  'Jobs heading': 'I (→ worker tray «Δουλειές», en «Tasks» vs «Jobs»)', 'Assign button': 'U', 'Overdue heading': '—', 'Overdue job card': 'U; M (tr, en)', 'Upcoming jobs row': '—',
  'What happened heading': '—', 'What happened 1': 'W; T (en)', 'What happened 2': '—', 'What happened 3': 'W; I («δουλειά» vs heading «Εργασίες»); M (tr, en)', 'Details fold': '—', 'History row': '—',
  'Tab 1': '—', 'Tab 2': 'I (el: tab «Φυτά», header «Καλλιέργειες»; tr: «Ürünler» vs «Ürün bilgisi» for a pesticide)', 'Tab 3': '—', 'Tab 4': '—', 'Tab 5': '—',
  'Board heading': '—', 'Board chip': 'I (en: «short» vs «missing»)', 'Board ordered line': '—', 'Board supply line': 'W; J',
  'Dispatch heading': 'I (→ «φεύγουν», «Φορτώθηκε», «Απευθείας φόρτωση»)', 'Dispatch held mark': '—', 'Dispatch copy button': '—',
  'Store heading': 'I («αποθήκη» = harvest store here, inputs screen in Άλλα)', 'Store age': '—', 'Store note': 'J; W', '7-day number label': '—',
  'More: register row': 'I (→ Σήμερα line without «(προσχέδιο)»)', 'More: stock row': 'I (el «Αποθήκη» twice; en «Stock» here, «Store» on the harvest form)', 'More: worker view row': '—', 'More: money row': 'I (tr: «Kasa» = cash book here and «kasa» = crate elsewhere)',
  'Harvest form: who cut': '—', 'Harvest form: destination heading': '—', 'Harvest form: to store': 'I (→ Άλλα «Αποθήκη»)', 'Harvest form: direct load': 'I (en «dispatch» vs el «φόρτωση»)', 'Harvest form: held chip': 'I (no word for what ends: «έως» alone)',
  'Spray form: start label': 'W', 'Spray form: save': 'I (→ Σήμερα button «Νέος ψεκασμός»)', 'Spray form: save + another product': 'W',
  'Parcel page: REI fact': 'J; I (→ timeline «είσοδος μετά τις»)', 'Parcel page: timeline spray event': 'W; I', 'Parcel page: field-cut block heading': 'I («κοπή» = field clearing here, harvest cut on Σήμερα)',
  'History: spray card (first)': 'I («Επανείσοδος από», «Αναμονή λήγει»); M (tr, en)', 'Board crop sheet: «loaded» button': 'U (the action button reads as the state; after a tap «Φορτώθηκε · αναίρεση»)', 'Board crop sheet: store gap line': '—',
  'Weather sheet: hourly note': 'T (tr)', 'Worker: today heading': 'I (→ owner «Εργασίες»)', 'Worker: done button': '—', 'Worker: not done button': '—', 'Worker: tray 1': 'I (→ owner «Εργασίες»)',
  'Worker: tray 3': 'I (el «Σημείωση» = observation tab, and «Σημείωση για αύριο» on the same screen; tr/en «Observation»)', 'Worker: take free job': '—',
};
const SCREEN = { today: 'Σήμερα', orders: 'Παραγγελίες tab', more: 'Άλλα', harvest: 'Harvest form (owner)', spray: 'Spray form', parcel: 'Parcel page Πευκάκια', history: 'Ιστορικό', cropsheet: 'Crop sheet from the Παραγγελίες board', weather: 'Weather sheet', worker: 'Worker screen' };
const rows = raw.filter((r) => !DROP.has(r.label));
const esc = (s) => String(s).replace(/\|/g, '\\|');
const L = ['# Language samples (el | tr | en)', '',
  `${rows.length} strings as rendered on the built app (main bc05bca), season Demo, 375 px, clock Fri 20 Nov 2026 12:30 Athens; collected by scripts/lang.cjs (same state, language switched in Άλλα → EL / TR / EN). Text is quoted as rendered (line breaks collapsed). Names of parcels, workers and clients are Demo data (fictional).`, '',
  'Flags: **W** wordy · **J** jargon/technical · **U** unclear action · **I** inconsistent term (same thing named differently, or one word for two things; the arrow names the other place) · **M** mixed language · **T** wrong/odd translation · **X** untranslated · **—** no flag. A flag with a language in brackets applies to that language only.', '',
  '| # | Screen | Element | el | tr | en | Flags |', '|---|---|---|---|---|---|---|'];
rows.forEach((r, i) => L.push(`| ${i + 1} | ${SCREEN[r.screen] ?? r.screen} | ${esc(r.label)} | ${esc(r.el)} | ${esc(r.tr)} | ${esc(r.en)} | ${esc(F[r.label] ?? '?')} |`));
const count = (k) => rows.filter((r) => (F[r.label] ?? '').split(/[;,]/).some((x) => x.trim().startsWith(k))).length;
L.push('', '## Flag counts', '', ['W', 'J', 'U', 'I', 'M', 'T', 'X'].map((k) => `- ${k}: ${count(k)}`).join('\n'), `- no flag: ${rows.filter((r) => F[r.label] === '—').length}`, '');
L.push('## Terms for one thing (quoted, from the table and the screens measured)', '',
  '- Re-entry end of Πευκάκια: «Επανείσοδος έως Σάβ 21 Νοε, 09:00» (Σήμερα, parcel page, worker) · «είσοδος μετά τις Σάβ 21 Νοε, 09:00» (parcel timeline) · «Επανείσοδος από Σάβ 21 Νοε, 09:00» (Ιστορικό).',
  '- Waiting period (PHI) end: «αναμονή έως …» (Σήμερα fold) · «Κοπή από …» (Χωράφια, parcel page) · «συγκομιδή μετά τις …» (timeline) · «Αναμονή λήγει …» (Ιστορικό) · «Τέλος αναμονής» (wait sheet) · «… έως …» (harvest chip).',
  '- Unknown PHI: «Άγνωστη αναμονή» (urgent line, cut sheet, Φυτά) · «Λείπει αναμονή» (Σήμερα fold row) · «άγνωστο» (cut sheet, harvest chip) · «Αναμονή: άγνωστη» (wait sheet).',
  '- Harvesting: «κοπή» (Σήμερα block, last-cut line, What happened) and «συγκομιδή» (buttons, forms, Ιστορικό); «Κοπή / καθαρισμός» on the parcel page is a different activity (field clearing).',
  '- Planting: «φυτεύσεις» (Σήμερα, Φυτά header) · «φυτείες» (harvest form «Όλες οι άλλες φυτείες», parcel page «Φυτείες», job-form error «φυτείες»).',
  '- Jobs: «Εργασίες» (owner) · «δουλειές» (What happened, worker screen) · en «Tasks» (owner heading) and «Jobs» (worker).',
  '- Outgoing crates: «φεύγουν» (board) · «Αποστολή» (per client) · «Φορτώθηκε» (crop sheet button) · «Απευθείας φόρτωση» (harvest destination; en «Direct dispatch»).',
  '- «Αποθήκη»: the harvest store (Παραγγελίες «Συγκομιδή στην αποθήκη», harvest destination) and the plant-protection/fertiliser inputs screen (Άλλα → Αποθήκη); en «Store» and «Stock».', '');
fs.writeFileSync(path.join(EV, 'language-samples.md'), L.join('\n') + '\n');
console.log(rows.length, rows.filter((r) => !F[r.label]).map((r) => r.label));
