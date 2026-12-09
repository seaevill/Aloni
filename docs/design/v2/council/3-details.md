# 3 – Details review (Aloni, origin/main ac384f8, 2026-11-28)

Reviewer: «details» (polish). Bora: «the smallest detail you might call silly is big for me».

**Method.** `git archive origin/main` of the eval clone into `scratchpad/design/src` (the shared clone's working tree had diverged from origin, so it was left untouched), `npm run build`, `vite preview --port 4193`. Playwright Chromium 1243, iPhone-like 390×844 and 375×812, deviceScaleFactor 2, `isMobile`, `hasTouch`, locale el-GR, Europe/Athens. Owner walk: first visit (onboarding), empty farm, then Demo «Επίδειξη: πλήρης σεζόν» via Άλλα → Ρυθμίσεις, every tab, every Άλλα screen, the quick-add, weather, tomorrow and share sheets, the spray / harvest / job forms, an empty submit, offline, landscape 812×375, «Φως ημέρας», demo delete, and the worker view in Greek and Hindi including «Έγινε». Scripts: `scratchpad/design/scripts/walk.js`, `walk2.js`, `walk3.js`. Screenshots: `scratchpad/design/details-shots/` (`390-<screen>.png` = viewport, `390-<screen>-full.png` = whole page, `crop-<screen>-N.png` = 1700 px slices of the full page, `.txt` = page text + `document.title`). Source paths below are relative to `app/src/`.

**Limits.** Chromium, not WebKit: native date/time pickers render as `mm/dd/yyyy, 12:03 AM` here; on an iPhone they follow the phone's region, so that look is NOT reported (only consequences that hold on iOS too). Chromium applies `hyphens:auto` for Greek; WebKit may hyphenate less, but the fix (no hyphenation on names) is right for both. Findings already in `docs/reviews/team/2026-11-28-evaluation/2-interface.md` (UI-01…UI-19) are not repeated unless I found a new symptom («see UI-xx»).

Effort: XS ≤ 10 lines, S ≤ 60, M ≤ 200. «needs glossary» = the fix needs a Greek term not in `docs/i18n/glossary-el.md`; no term is invented here.

---

## Findings

### A. Greek text and wording

1. **Onboarding speaks «εσύ», the rest of the app «εσείς».** First screen. Evidence: `details-shots/390-00-first.png` «Το Αλώνι σου … τις κλούβες σου»; `i18n/ui.el.json:9-10`; Today's welcome says «του κτήματός σας». Fix: «Το Αλώνι σας», «…τις κλούβες σας». XS. [Greek text]
2. **Orders note in the informal imperative.** Άλλα → Παραγγελίες. `i18n/el.json:738` «Φόρτωσε το αντίγραφο…». Fix: «Φορτώστε το αντίγραφο…». XS. [Greek text]
3. **Crops tab is «Φυτά»; glossary says «Καλλιέργειες».** Bottom nav and Crops title. `390-crops.png`; `ui.el.json:8`; Today's own KPI says «Καλλιέργειες 9» (`crop-today-3.png`). Fix: «Καλλιέργειες» (check the 4-tab nav at 320 px) or record «Φυτά» as the short tab name in the glossary. **needs glossary / Bora.** XS. [Greek text]
4. **«Φυτεία» and «φύτευση» for the same thing.** Crop detail «Φυτείες 1» + heading «Φυτείες», Parcel detail «Φυτείες», spray errors, welcome step 2, vs «6 φυτεύσεις», «Φυτεύσεις: 12», «Φύτευση». `390-crop-detail.png`, `crop-parcel-detail-0.png`; `el.json:300,338,521,555,581,626,684`, `ui.el.json:517-518,558-560,575-576`. Glossary term: «φύτευση / σπορά». Fix: replace all 14 «φυτεία…» with «φύτευση…»; add `φυτει` to the banned block. S. [Greek text]
5. **«μπλοκαρισμένες» (anglicism).** Today «5 από 11 μπλοκαρισμένες» + 3 explanation strings. `390-today.png`; `el.json:320,327,353,412`. Fix: subtitle «5 από 11 σε αναμονή ή άγνωστη αναμονή» (existing wording); the explanations need a verb – **needs glossary**. XS. [Greek text]
6. **Three wordings for the same «held or unknown» count on one page.** Today: «+5 σε αναμονή ή άγνωστο», «4 σε αναμονή ή άγνωστη αναμονή», «5 από 11 μπλοκαρισμένες» (`390-today.txt` lines 21, 29, 126). «άγνωστο» does not agree with «φυτεύσεις». Fix: one string «σε αναμονή ή άγνωστη αναμονή». XS. [Greek text]
7. **Harvest chip «Ρόκα άγνωστο».** `390-harvest.png`; `el.json:337`. Fix: «Ρόκα · άγνωστη αναμονή». XS. [Greek text]
8. **«Το αναλαμβάνω» next to «Την πήρε ήδη κάποιος άλλος».** Worker «Ελεύθερες δουλειές». `ui.el.json:292-293`. The object is «δουλειά». Fix: «Την αναλαμβάνω». XS. [Greek text, worker]
9. **«1 φυτεύσεις».** Orders per-crop summary (`390-orders.txt` «Έτοιμες για κοπή: 1 φυτεύσεις»). Fix: route through `i18n/plural.ts`. XS. [Greek text]
10. **Screen names differ from the menu that opens them.** Menu «Αρχείο ψεκασμών (προσχέδιο)» vs Settings «ΑΦΜ (Άλλα → Μητρώο ψεκασμών)» (`el.json:573`) – Bora follows the arrow and finds no «Μητρώο»; menu «Παραγγελίες και διαθέσιμες κλούβες» vs title «Διαθέσιμες κλούβες» (`el.json:737`). Fix: `ready.vat` → «ΑΦΜ (Άλλα → Αρχείο ψεκασμών)»; title = menu label. XS. [Greek text] *(hata-161b, 2026-12-09: the menu row «Παραγγελίες και διαθέσιμες κλούβες» no longer exists. The real names are the tab «Παραγγελίες» (`ui.tab.orders`) and, inside it, the heading «Διαθέσιμες κλούβες» (`orders.title`); hints say «Παραγγελίες → Διαθέσιμες κλούβες» and «Παραγγελίες → Πελάτες», in the hint's own language. `app/tests/unit/menu-paths.test.ts` pins it.)*
11. **«Εργασίες» / «+ Ανάθεση δουλειάς» / «Ανάθεση εργασίας» / worker «Δουλειές».** `crop-today-1.png`, `crop-job-top.png`; `el.json:517,550,781`. Fix: one noun everywhere (glossary Hindi table already uses «Δουλειές»). XS. [Greek text]
12. **«Εμβαδόν» and «Έκταση» for one area.** Parcel detail «Εμβαδόν 12 στρ.» (`el.json:79,100,679`) vs spray calculator/fertiliser «Έκταση…» (`ui.el.json:518,558`). Fix: one term, into the glossary. **needs glossary.** XS. [Greek text]
13. **«αρχική οθόνη» vs «Οθόνη Αφετηρίας», «Safari» vs «Σαφάρι».** Install card and steps (`ui.el.json:191-198`) vs Settings (`el.json:75,565-566`). Step 3 must quote the exact Greek iOS share-sheet label or Bora will not find it. Fix: check the label on Bora's iPhone, use it in all three; keep «Safari» in Latin. **needs glossary** (iOS term). XS. [Greek text, PWA]
14. **Brand spelled two ways on one screen.** Today: header «Αλώνι», card «Βάλτε το Aloni…»; steps «Ανοίξτε το Aloni». `390-today.png`. Fix: «Αλώνι» in every Greek string (from `config.ts`). XS. [Greek text]
15. **«Σήμερα μέγιστη / ελάχιστη» shows «3–17°» (min–max).** Today tile; the weather sheet table is max then min. `crop-today-1.png`, `390-weather.png`; `el.json:667`. Fix: label «ελάχιστη – μέγιστη», or print «17° / 3°». XS. [Greek text, numbers]
16. **«Εκδόθηκε: άγνωστο: δεν αναγράφεται…» – two colons.** Weather sheet. `390-weather.png`; `ui.el.json:90`. Fix: «άγνωστο – δεν αναγράφεται ώρα έκδοσης». XS. [Greek text]
17. **«6 φυτεύσεις ελεύθερες για κοπή (πατήστε)».** Today. `crop-today-0.png`; `el.json:321`. A button never says «press». Fix: drop «(πατήστε)», add a disclosure chevron (#59). XS. [Greek text, touch]
18. **«Σήμερα έγιναν» and «Έγιναν σήμερα» on the same page.** `crop-today-1.png`, `crop-today-3.png`. Fix: «Έγιναν σήμερα» in both. XS. [Greek text]
19. **All-caps emphasis in body text.** Register «ΠΡΟΣΧΕΔΙΟ – το ετοίμασε…» (`390-register.png`), install warning «ΞΕΧΩΡΙΣΤΑ» (`ui.el.json:199`), share «ΕΠΙΔΕΙΞΗ – φανταστικά στοιχεία» (`ui.el.json:27`). Glossary: no all-caps except badges. Fix: sentence case + bold. XS. [Greek text, typography]
20. **«ακόμα»/«ακόμη», «πριν τη»/«πριν από τη».** Settings notifications «δεν στέλνει ακόμα» vs «ακόμη» elsewhere; rule «Αναμονή πριν τη συγκομιδή» vs glossary «πριν από τη». `390-settings.txt` lines 51, 58. Fix: «ακόμη», «πριν από». XS. [Greek text]
21. **Demo seed: «στο Λάκκα».** Worker note «Έλεγχος της άρδευσης στο Λάκκα» (`390-worker.txt` line 40). Fix in seed: «στη Λάκκα». XS. [Greek text]
22. **Group header = item name.** Άλλα: group «Πληροφορίες» holds the row «Πληροφορίες» (`ui.el.json:587`). Fix: drop the header for a one-row group, or rename it – **needs glossary**. XS. [Greek text]

### B. Numbers, dates, units

23. **Money without thousands separator.** Ταμείο «1025,35 €», «Έσοδα: 5153,95 €». `390-money.png`; `i18n/format.ts:57-65` builds `${whole}${sep}${frac} €` with no grouping. Glossary: «1.250». Fix: group `whole` by 3 with «.» (string op, no float) + unit tests (100000 → «1.000,00 €», −120000 → «−1.200,00 €»). S. [numbers]
24. **Crates printed three ways.** Today/tomorrow «Λείπουν 1½», «10½»; Orders week table «56,5», «10,5». `crop-today-2.png`, `390-orders.txt`. Fix: one `formatCrates()` (quarter glyphs already in `orders/dispatch.ts:6`) used by the orders table too. S. [numbers]
25. **Hindi screens mix decimal marks.** `formatDose` uses «,» for hi (`format.ts:39`), `formatQty`/`formatDerived` use «.» for hi (`format.ts:33`): one worker card can show «0,1 kg/στρ.» next to «2.5». Fix: comma for hi in `separator()` too (the dose comment's reason applies to all numbers). XS. [numbers, worker]
26. **Five date styles.** «Δευ 30 Νοε» (tasks), «13 Δεκ, 09:00» (wait bars, no weekday), «29 Νοε 2026, 00:04» (register), «Κυριακή 29/11» and week columns «23/11» (`ui/Orders.tsx:18`, numeric month), «Κυρ 29» (weather strip). Glossary: «Δευ 16 Νοε». Fix: one `fmtDay()` / `fmtDayTime()` in `i18n/format.ts`; orders columns «Δευ 23 Νοε». S. [numbers]
27. **«Έγιναν σήμερα» rows print today's date.** «Σπανάκι · Πευκάκια · Θεόδωρος / 29 Νοε, 09:00» (`crop-today-1.png`). Fix: only «09:00» when the day is today. XS. [numbers]
28. **Date splits from its month at a line end.** «Κόλιανδρο · Πευκάκια · Θεόδωρος · Δευ 30 / Νοε» (`crop-today-1.png`). Fix: U+00A0 inside formatted dates, as `formatArea` does for «στρ.». XS. [numbers, typography]
29. **Temperatures without unit, uneven precision.** «3–17°», «0,5–15,5°», hourly «7,2°». Glossary: «18 °C». `crop-today-2.png`; `ui.el.json:82` `"{v}°"`. Fix: «°C» on tiles and sheet; whole degrees for display (`formatDerived(n,0)`, display only). XS. [numbers]
30. **Hourly forecast: hour and temperature glued.** Weather sheet «06:003°», «09:007,2°», «12:0014,2°». `390-weather.png`; `ui/WeatherSheet.tsx:26` puts `<strong>` and `<span>` in a `.card` with no gap. Fix: a flex row with `justify-content:space-between` (or « · »). XS. [numbers, typography]
31. **Rows of «—» for days without forecast.** Crop detail weather grid «Κυρ 6 Δεκ —» … «Πέμ 10 Δεκ —» (`crop-crop-detail-0.png`). Fix: render only days with data. XS. [states]
32. **Zero/dash noise.** «2 καθυστερημένες · 0 σήμερα · 4 επόμενες…»; «0 mm» under every dry day; customers «Αυτή την εβδομάδα: —» ×6. `390-today.txt` 56, `crop-today-2.png`, `390-customers.txt`. Fix: omit zero parts and empty values. XS. [numbers, states]
33. **Abbreviations on chips; two forms on one page.** «Κλούβες 7 ημ.» vs «Κλούβες 28 ημερών» (Today), stock chips «6 ημ. στην αποθήκη», «Καθυστερεί 5 ημ.». Glossary: no abbreviations outside tables. `390-today.png`, `390-stock.png`. Fix: «Κλούβες 7 ημερών», «6 ημέρες στην αποθήκη». XS. [numbers, Greek text]
34. **Formulation code splits from its number.** Job form chips «…722 g/L / SL», «Διφενοκοναζόλη 25% / EC». `crop-job-top.png`. Fix: at render, U+00A0 before the trailing formulation code and between number and unit (display only; stored name unchanged). XS. [typography, numbers]
35. **Derived volumes with uneven precision; «ET0».** Water card «77 m³» vs «74,2 m³». `crop-parcel-detail-2.png`. Fix: one `formatDerived(n,1)`; «ET₀». XS. [numbers]

### C. Typography and layout

36. **Hyphenation breaks names.** `hyphens:auto` on `h1`, `.card`, `.seg button` (`ui/styles.css:11,13,30`) → «Αζοξυ-στροβίνη», «Κο-ντά στο Ρέμα», «Προγραμματι-σμένη», worker tray «Συγκο-μιδή», «έγκρι-σης». `crop-today-3.png`, `390-spray.png`, `crop-harvest-0.png`, `390-worker.png`, `390-register.png`. Product names stay as on the label (glossary). Fix: `hyphens:manual`; keep `overflow-wrap:break-word`. XS. [typography]
37. **Three page-header styles for sibling screens.** Dark band + back (Spray, Parcel detail, Register); plain title + back (Crop detail, Ταμείο, Εργάτες, Ρυθμίσεις, Ημερολόγιο); no back at all (Harvest form, Job form, Share, Αποθήκη). Tabs too: Today/Parcels band, Crops plain. `390-spray.png`, `390-crop-detail.png`, `390-harvest.png`, `390-stock.png`, `390-parcels.png` vs `390-crops.png`. Fix: one `<PageHead title back?>`; every non-tab screen: band + «Επιστροφή». M. [typography, touch]
38. **Sticky back bar slides under the demo ribbon.** Settings scrolled: «Επιστροφή» overlaps the «Επαναφορά επίδειξης» button. `390-settings.png`, `390-02-demo-loading.png`. Cause: `.demo-ribbon{position:sticky;top:0;z-index:4}` (`ui/ds/ds.css:118`) and `.topbar{position:sticky;top:0;background:var(--bar)}` (`ui/styles.css:103`, 97 % opaque + blur, not full-bleed). Fix: `top:var(--ribbon-h,0)`, full-bleed bar. S. [typography]
39. **16 px strip above the demo ribbon.** Every Demo screen: page background above the amber ribbon. Top of `390-today.png`, `390-crops.png`. Cause: `main` top padding; ribbon has negative inline but not top margin. Fix: `margin-block-start:calc(-1*var(--sp-16))`. XS. [typography]
40. **Cards inside cards.** Parcels list, Εργάτες list, Stock product rows, Crop-detail planting card → weather tiles. `390-parcels.png`, `390-workers.png`, `390-stock.png`, `crop-crop-detail-0.png`. Double shadow/radius reads as a glitch. Fix: outer wrapper not a `.card`. S. [typography]
41. **Crop list cards touch.** Crops tab: 0 px gap, shadows merge. `390-crops.png`. Fix: list `gap:var(--sp-10)` as on Parcels. XS. [typography]
42. **Divider under the last row.** Today «Σήμερα έγιναν», quick-add sheet, Stock «Συγκομιδή στην αποθήκη». `crop-today-3.png`, `390-quick.png`, `390-stock.png`. Fix: `.ds-row:last-child{border-bottom:0}`. XS. [typography]
43. **Same role, different weights.** Parcel and worker names 900, crop names and list titles 700. `390-parcels.png`, `390-crops.png`, `390-workers.png`. Fix: one `--fw-title` (700). XS. [typography]
44. **Chip text alignment varies by form.** Spray chips left; Job form same chips centred; Harvest crop chips left, worker/destination centred; parcel-detail planting chip: name centred over a left-aligned meta line. `crop-spray-1.png` vs `390-job.png`, `crop-harvest-0.png`, `crop-parcel-detail-0.png`. Fix: start-aligned multi-line chips everywhere. XS. [typography]
45. **Parcel name floats mid-card in «Κοπή σήμερα».** Mid-card when a wait ring is present, right-aligned otherwise (`crop-today-0.png`). Fix: parcel under crop name, ring right. XS. [typography]
46. **Today KPI columns start at different heights.** «Για κοπή σήμερα» ~16 px lower than «Κλούβες 7 ημ.» (`390-today.png`). Fix: `align-items:start`. XS. [typography]
47. **Two primary buttons, one wraps.** «Νέος ψεκασμός» (1 line) beside «Καταγραφή συγκομιδής» (2 lines). `390-today.png`. Fix: stack full-width or short labels matching quick-add (#49). XS. [typography]
48. **Orphan last word on wide buttons.** «Αποθήκευση και άλλο προϊόν στο ίδιο / μείγμα», «Μηχανικό αρχείο / (2η μορφή)». `crop-spray-1.png`, `390-register.png`. Fix: `text-wrap:balance` on `.btn`. XS. [typography]
49. **One action, several labels.** «Καταγραφή συγκομιδής» (Today, form title), «Συγκομιδή» (quick-add), «Καταγραφή» (submit); quick-add «Παρατήρηση» vs worker tray «Σημείωση» with a camera icon. `390-today.png`, `390-quick.png`, `390-harvest.png`, `390-worker.png`. Fix: entry label = form title; worker tray «Παρατήρηση» (glossary). XS. [Greek text, worker]
50. **Sheet headers inconsistent.** Weather/tomorrow sheets have an icon, quick-add none. `390-quick.png`, `390-weather.png`, `390-tomorrow.png`. Fix: `DetailSheet` icon slot always or never. XS. [typography]
51. **Weather legend is a sentence above a table.** «Ημέρα · μέγιστη · ελάχιστη · βροχή · άνεμος». `390-weather.png`; `ui.el.json:86`. Fix: a real `<thead>` aligned to the columns. XS. [typography, accessibility]
52. **Dead space.** «Πρόγραμμα λίπανσης» heading → 80 px → text (`crop-crop-detail-0.png`); worker «Τα δεδομένα σας» card 190 px for one line (`crop-worker-hi-0.png`); 120 px blank above spray buttons (`crop-spray-1.png`); padding under the parcel sketch (`390-parcel-detail.png`). Fix: trim those margins/min-heights. XS. [typography]
53. **Link buttons aligned three ways.** «Kc από τον γεωπόνο» indented, «Παροχή άρδευσης (m³/ώρα)» centred, «Διαγραφή» centred. `crop-parcel-detail-2.png`, `crop-parcel-detail-0.png`. Fix: one start-aligned `.btn.link`. XS. [typography]
54. **Language picker: «EL TR EN» + «हिन्दी» alone on row 2.** Άλλα and worker. `390-more-full.png`, `390-worker.png`. Fix: 2×2 grid, native names «Ελληνικά · Türkçe · English · हिन्दी». XS. [typography, worker]

### D. Icons and states

55. **Register demo badge shows a solid black square.** «■ ΕΠΙΔΕΙΞΗ». `390-register.png`. Cause: `.badge::before` always draws a masked box (`ui/styles.css:110`); the plain demo badge sets no `--badge-icon`, so the mask is empty and the full box paints. Fix: no `::before` unless an icon is set, or give it the «info» icon. XS. [states]
56. **One idea, four icons.** Hold = lock (Today bars), hourglass (Crops «Σε αναμονή»), clock (Today «Λείπει αναμονή»; also stock «days»), colour emoji 🔒 (Harvest chips). `crop-today-0.png`, `390-crops.png`, `390-harvest.png`, `390-stock.png`. Fix: lock only for a PHI/REI hold, clock for durations, no emoji. S. [states]
57. **Shortage and to-do look like a safety block.** Tomorrow «Λείπουν 2» crates and Settings «τι λείπει» use the dark-red lock `.badge.blocked`. `crop-today-2.png`, `390-settings.png`. Red + lock must mean «do not harvest» only. Fix: amber `.badge.warn` for shortages; a ○/✓ checklist for setup. XS. [states]
58. **Duplicate icons in Άλλα.** Πελάτες = Εργάτες (two people), Αρχείο ψεκασμών = Εβδομαδιαία αναφορά (document). `390-more-full.png`. Fix: distinct icons. XS. [states]
59. **Text glyphs as icons.** «✓ Έγινε / ✗ Δεν έγινε», «＋ Σημείωση για αύριο» (full-width plus, `ui.el.json:302`) beside «+ Ανάθεση δουλειάς» (ASCII), «‹ Σήμερα Αύριο ›», UA `<summary>` triangles «▼ Λάκκα», «▶ आपका डेटा». `390-worker.txt`, `390-orders.txt`, `390-crop-detail.png`, `crop-worker-hi-0.png`. Fix: `<Icon>` for check/x/plus/chevron; `summary{list-style:none}` + app chevron. S. [states, typography]
60. **Worker bell count floats in the page corner.** A lime «3» alone top-right; the bell shows no count. `390-worker.png`, `crop-worker-hi-0.png`. Cause: `.worker-head .bell-btn{position:static}` (`ui/ds/ds.css:166`) removes the containing block for `.bell-count{position:absolute}` (`ui/ds/ds.css:163`). Fix: `position:relative`. XS. [worker, states]
61. **Active tab has two indicators.** Lime pill AND a green bar on the top edge. Any nav, e.g. `390-crops.png`. Fix: keep the pill only. XS. [states]
62. **Empty states differ.** Empty Today: illustration + steps + buttons; empty Parcels: «Δεν υπάρχουν δεδομένα.» + button; Season calendar: 12 cards × «χωρίς καταγραφή» twice. `390-01-empty-today.png`, `390-01-empty-parcels.png`, `390-season-cal.png`. Fix: one `<Empty icon title action>`; one line when a crop has no records. S. [states]
63. **Full-season demo load: no feedback on the button.** Button unchanged; «Η επίδειξη φορτώθηκε.» appears 300 px lower. `390-02-demo-loading.png`. Fix: busy state «Φόρτωση…» then a toast. S. [states, motion]
64. **Offline chip pushes the header down and says little.** «Εκτός σύνδεσης» full-width pill, 70 px, no icon (`375-offline-today.png`). Fix: overlay chip (the `.offline-note` fixed style at `ui/styles.css:241` exists), icon, and «όλα αποθηκεύονται στο τηλέφωνο». S. [states, PWA]
65. **Same sentence under every item.** Worker «Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί…» per done job; Today «Πηγή: υπογεγραμμένη ετικέτα» per card; Settings 16 × «Χωρίς έγκριση γεωπόνου…». `390-worker.txt`, `crop-today-0.png`, `390-settings.txt`. Fix: say it once, mark only exceptions. S. [states]
66. **Worker «Έχουν γίνει» not in date order.** 14 Νοε, 9 Νοε, 26 Νοε (`390-worker.txt` 56-64). Fix: newest first. XS. [worker, states]
67. **Ταμείο disclaimer styled as an error; two identical primaries.** Amber box with red border for «Προσωπικό βιβλίο…»; «+ Έσοδο» and «+ Έξοδο» same dark button. `390-money.png`. Fix: muted note; one primary. XS. [states]

### E. Touch, forms, keyboard

68. **Opening a screen keeps the old scroll position.** Today at 2500 px → «+ Ανάθεση δουλειάς» → job form opens at scrollY 1335 (its lower half). `375-scroll-after-nav.png`, `390-job.png`, walk2 log. Fix: `scrollTo(0,0)` on forward navigation in `ui/nav.ts`; restore on back. S. [touch, motion]
69. **Default tap highlight.** Computed `-webkit-tap-highlight-color: rgba(51,181,229,.4)` on body and buttons → iOS flash on top of the app's own `:active` scale (`ui/ds/motion.css:3`). Fix: `-webkit-tap-highlight-color:transparent`; pressed background on `.ds-row`/chips. XS. [touch]
70. **Sticky submit / FAB cover content.** Spray CTA over product chips; worker «पक्का करें» over the note input; FAB over «Καταγραφή συγκομιδής» in «Φως ημέρας». `390-spray.png`, `375-worker-done-toast.png`, `375-sun-today.png`. Fix: `scroll-padding-bottom` + bottom padding = bar height; no FAB on forms (see UI-09). S. [touch]
71. **Bottom tabs stay visible inside forms.** Spray/Harvest/Job keep the 4 tabs; a stray tap on «Άλλα» drops the form. `390-spray.png`, `390-harvest.png`. Fix: hide `nav.tabs` on form routes. S. [touch]
72. **Worker tray narrower than the screen.** Ends ~48 px before the right edge; content peeks out. `390-worker.png`, `375-worker-done-toast.png`. `.worker-tray` negative margins (`ui/styles.css:197`) in a non-full-width parent. Fix: `position:fixed; inset-inline:0`. XS. [worker, touch]
73. **No autocapitalise/autocorrect hints.** Names (`ui/Workers.tsx:87`, `ui/Customers.tsx:68`, `ui/ParcelForm.tsx:63`, `ui/Readiness.tsx:44`) lack `autoCapitalize="words"`; codes (ΟΣΔΕ `ParcelForm.tsx:74`, reg. no. `ProductForm.tsx:55`, batch `StockForms.tsx:39`, lot `PlantingForm.tsx:101`, prescription `SprayForm.tsx:177`) get iOS autocorrect. Fix: names `autoCapitalize="words" spellcheck={false}`; codes `autoCapitalize="characters" autoCorrect="off" spellcheck={false}`. S. [touch]
74. **No `enterKeyHint` on any of 39 inputs.** iOS «return» does nothing. Fix: `"next"`/`"done"`. S. [touch]
75. **Half crates cannot be typed.** Orders hold «1½», «10½», harvest uses `inputMode="numeric"` and −1/+1/+5/+10 (`ui/HarvestForm.tsx:119`, `crop-harvest-0.png`). Fix if half crates are harvested: `decimal` + «+½». **needs Bora decision.** XS. [touch, numbers]
76. **Dose unit is a separate later step.** Step 3 dose box, step 4 «Μονάδα δόσης». `crop-spray-1.png`. Fix: unit chips under the dose, chosen unit as suffix in `.inbox`. S. [touch]
77. **Start time empty, end time pre-filled.** Spray form and worker «Έγινε» form. `crop-spray-1.png`, `375-worker-done-toast.png`. **needs Bora decision** (pre-fill both, or ask duration). S. [touch, worker]
78. **Customer phone not tappable.** No `tel:` link in `ui/`. `390-customers.txt`. Fix: `<a href="tel:…">`. XS. [touch]
79. **Scroll chaining / bounce.** No `overscroll-behavior` anywhere: sheet scroll continues into the page; pull-down on Today shows light page above the dark band. Fix: `.ds-sheet-body{overscroll-behavior:contain}`; html background = band colour at the top. XS. [motion, touch]
80. **Delete: undo in one place, bare link in another.** Demo delete has a good undo toast (`375-demo-delete.png`); irrigation «Διαγραφή» is an underlined link inside the card (`crop-parcel-detail-0.png`). Fix: same undo toast for all deletes; danger-secondary style. (Check the path in the water/fert card first.) S. [states, touch]

### F. PWA, platform, accessibility

81. **Page title never changes and is Latin.** `document.title` = «Aloni» on every tab (walk2 log). Fix: «Χωράφια · Αλώνι» etc. (app switcher, VoiceOver). S. [PWA, accessibility]
82. **Home-screen name English/Latin.** Manifest `name`/`short_name` «Aloni», `description` in English, `apple-mobile-web-app-title` «Aloni» (`app/index.html`, `dist/manifest.webmanifest`). Fix: `short_name «Αλώνι»`, Greek description (name is provisional – Bora). XS. [PWA]
83. **Status bar does not match the header.** `theme-color #134a2b` (old palette) vs band `#0b3525`; no `apple-mobile-web-app-status-bar-style`. Fix: theme-color from tokens; `black-translucent` + `env(safe-area-inset-top)` padding on band/ribbon. Extends UI-15. S. [PWA]
84. **No iOS launch image; manifest background mismatch.** No `apple-touch-startup-image` (white flash); `background_color #edf2e8` ≠ page `#f5f2e9`. Fix: match colour; optional startup images. S. [PWA]
85. **Landscape ignores the notch sides.** `viewport-fit=cover`, but no `safe-area-inset-left/right` anywhere. `landscape-today.png` (FAB detached at the far right). Fix: `max(var(--sp-16), env(safe-area-inset-left))` on main, nav, ribbon, FAB. XS. [PWA]
86. **Splash logo still under every page** (UI-03 still open on ac384f8): Today bottom, Workers, Job form, worker view top. `crop-today-3.png`, `390-workers.png`, `390-job.png`, `390-worker.png`. Listed again: the single most visible «unfinished» sign. XS. [PWA]
87. **Hindi line height and dose size.** Headings at `line-height:1.05` (`ui/styles.css:11`) are tight for Devanagari matras; the dose line on the worker card is 14 px («मात्रा: 0,1 kg/στρ.»). `crop-worker-hi-1.png`, `375-worker-done-toast.png`. Fix: `:lang(hi) h1,h2{line-height:1.3}`; dose at `--fs-18` bold. XS. [worker, typography]
88. **Worker view order.** Splash, translation notice, language, title, privacy card, THEN the demo ribbon, then the worker picker. `crop-worker-hi-0.png`. Fix: ribbon at the top like owner screens; privacy card collapsed below jobs after «Κατάλαβα». XS. [worker]
89. **Developer leftovers visible.** «Για προγραμματιστές» section in Settings; «έκδοση 0.0.0 · local». `390-settings.txt` 73, `390-more-full.png`. Fix: dev section only with `?dev=1`; show build date. XS. [states]
90. **No dark theme (`color-scheme: light`).** At 05:30 in the field the app is a white screen. Not a bug; backlog note – «Φως ημέρας» shows tokens can carry a third theme. **needs Bora decision.** M. [PWA]

---

## Count

**90 findings** (A Greek text 22 · B numbers 13 · C typography/layout 19 · D icons/states 13 · E touch/forms 13 · F PWA/platform 10). Needs glossary: #3, #5, #12, #13, #22. Needs Bora decision: #3, #75, #77, #82, #90.

## One-PR batches (one theme each, ≤ 450 changed lines), ordered by visible impact per effort

| # | Batch | Findings | Est. lines | Why this order |
|---|---|---|---|---|
| 1 | **«Things that look broken»** (CSS/markup) | 30, 36, 39, 41, 42, 55, 60, 61, 72, 86 | ~60 | Each is visible on the most-used screens and is a one-line fix: «06:003°», «Αζοξυ-στροβίνη», black square badge, floating «3», stray splash. |
| 2 | **«Greek wording pass»** (el.json / ui.el.json + banned lines) | 1, 2, 4, 6, 7, 8, 9, 10, 11, 14, 16, 17, 18, 19, 20, 21, 33 | ~120 | Bora reads Greek all day; string edits + glossary test. The 5 «needs glossary» items wait for batch 11. |
| 3 | **«Numbers and dates, one format»** (`i18n/format.ts` + call sites + tests) | 15, 23, 24, 25, 26, 27, 28, 29, 34, 35 | ~300 | Money without «.», three crate styles, five date styles. |
| 4 | **«One page header»** | 37, 38, 50, 88 | ~250 | Back missing on 4 screens; sticky overlap. |
| 5 | **«Forms that feel native»** | 68, 69, 70, 71, 73, 74, 76, 78, 79 | ~250 | Scroll reset, tap flash, keyboard hints, CTA clearance. |
| 6 | **«Icons mean one thing»** | 56, 57, 58, 59, 65, 67 | ~200 | Lock = hold only, red = danger only, no emoji/text glyphs. |
| 7 | **«Layout tidy»** | 40, 43, 44, 45, 46, 47, 48, 52, 53, 54 | ~200 | Card nesting, weights, alignment, dead space. |
| 8 | **«Empty, loading, offline»** | 31, 32, 62, 63, 64, 66, 80, 89 | ~250 | One `<Empty>`, busy buttons, calm offline chip, undo for all deletes. |
| 9 | **«PWA identity»** | 81, 82, 83, 84, 85 | ~150 | Title per screen, home-screen name (after Bora's name decision), status bar, notch. |
| 10 | **«Worker polish»** | 49, 75, 77, 87 | ~120 | After Bora answers #75/#77. |
| 11 | **«Glossary decisions»** (glossary first, then strings) | 3, 5, 12, 13, 22, 90 | ~60 | Needs Bora / Greek editor. |

## Already polished (keep)

Undo toast for demo delete (and the held 10 s worker actions) instead of «Are you sure?»; focus jumps to the first error on an empty spray submit (`role="alert"`, `tabindex=-1`); `inputMode="decimal"` on every dose/quantity field; area always «0,625 στρ.» with a non-breaking space; a real minus «−10,2 mm»; Devanagari font shipped offline; reduced motion handled; 56 px sheet close button with Escape/scrim/back.
