# Aloni redesign: flows and information architecture (design council, part 2)

Author: usability / IA lead. Date: 2026-11-28. The Athens clock already read «Κυρ 29 Νοε» while I was measuring.
Build measured: `main` **ac384f8** (after ev-1…ev-12 and is-7…is-11). Built with `vite build`, served with `vite preview` on port 4192, Chromium 375×812, touch, `el-GR`, Europe/Athens, Demo «πλήρης σεζόν (90 ημέρες)». Driver scripts and full-page shots are in `scratchpad/design/m/`: `m1.js` (Σήμερα), `m2.js` (other screens), `m3.js` (job form); shots `today-full.png`, `crop-spinach.png`, `parcel-pefkakia.png`, `worker-home.png`, `stock.png` and others.
Inputs: CLAUDE.md, TECH-SPEC §4 flows, `app/src/ui/nav.ts` + `App.tsx` + every screen file, `docs/reviews/team/2026-11-28-evaluation/1-usability.md` (U1–U25, tap counts measured at 682c32d), `docs/research/2026-11-28-product-research.md`, `docs/wiki/owner-preferences.md`, `takimlar/aloni-gelistirme/durum.json` (67 `sirada`, 22 `bekleyen_kararlar`), `docs/i18n/glossary-el.md`.
Nothing in the repo was changed.

**Limits.** Heights come from Chromium at DPR 1, not from an iPhone. The spray and harvest tap counts are the evaluation's measured values (682c32d). I counted the job-form and navigation taps on the rendered controls at ac384f8. A native date picker is counted as «picker» (at least 3 taps on iOS; the exact number is not known).

---

## 0. The problem in one table (measured today, ac384f8)

| Screen | Height (px) | Screens at 812 | What a farmer looks for, and where it is |
|---|---|---|---|
| Σήμερα (owner) | **4,112** | 5.1 | weather at y=2,253; REI nowhere; today's loads nowhere (only «Αύριο φεύγουν», at 2,575); the cut count shown 3 times (6 φυτεύσεις / 5 από 11 / 2 χωράφια) |
| Φυτά → Σπανάκι | **4,079** | 5.0 | a 14-day weather grid inside each planting (1,355 px for the first one); last spray at 3,447; plantings listed twice («Φυτείες» at 478 and «Φυτεύσεις» at 3,601) |
| Χωράφια → Πευκάκια | **4,876** | 6.0 | ΚΑΕΚ (830) comes before Φυτείες (1,351); Χρονολόγιο at 3,672 |
| Άλλα → Αποθήκη | **7,491** | 9.2 | label rows are signed here (safety-critical), under a name farmers called «not useful» |
| Άλλα → Αρχείο ψεκασμών | 4,170 | 5.1 | — |
| Άλλα → Παραγγελίες | 2,751 | 3.4 | today's loads are here, 2 taps from Σήμερα |
| Worker home | **3,204** | 3.9 | the worker's own jobs start at **2,130** (after 4 language buttons, the data notice, the worker picker, free jobs and notes) |
| Φυτά list / Χωράφια list / Άλλα | 1,305 / 1,970 / 1,417 | — | fine |

Diagnosis: nothing important is missing. The same fact appears in several places, and the daily facts sit under reference data. Weather appears in 3 places: the Σήμερα strip, every planting on the crop page, and the parcel page. Cut status appears in 4 places: three times on Σήμερα, plus the Φυτά chip and the Χωράφια chip. Plantings appear twice on one crop page. «Done today» appears twice on Σήμερα: «Έγιναν σήμερα» lists jobs and «Σήμερα έγιναν» lists records.

Design rules used below (all from Bora's 2026-11-27 feedback and CLAUDE.md):
1. **Σήμερα answers only «what do I do now?»** That means conditions (weather, re-entry, unknown waits), the day's cuts, sprays and jobs. Everything else gets one line with «›» or lives somewhere else.
2. **One fact, one home.** A fact about one crop lives on the crop page, and a fact about one parcel lives on the parcel page. Σήμερα may show a count that links there, never a second copy.
3. **Order by how often it is used, not by the data model**: daily first, then weekly, then yearly and administrative (ΚΑΕΚ, ΟΣΔΕ, topography) last.
4. **Never delete a function or a record.** «Remove» below always means: take it out of that screen's body; it stays reachable at the named place, and a test proves it.
5. The safety rules do not change. Held and unknown plantings never count as free or as supply. An unknown wait is never folded away silently; its count is always visible. No label value is invented. Unsigned rules decide nothing. Worker screens show no customers, orders or prices.

---

## 1. Screen inventory and verdict

Legend: **K** keep where it is · **M→X** merge into X · **N** remove from navigation or from the screen body (the function stays reachable where stated) · **R** reorder inside · **Ά** move under Άλλα.

### 1.1 Global chrome (every owner screen)

| Item | File | Verdict |
|---|---|---|
| Bottom bar: Σήμερα · Φυτά · Χωράφια · Άλλα. Αποθήκη is still routable as `#/…/stock` and has been shown under Άλλα since is-7 | `App.tsx`, `nav.ts` | **R** → 5 tabs, see §2 |
| UpdateBar, LeaveBar, DemoRibbon, SyncChip, RejectedList, BackupBanner, Toast | `App.tsx` | K (all conditional; same order, no change) |
| Onboarding (first run), WhatsNewSheet, InstallSheet card | `Onboarding.tsx`, `WhatsNewSheet.tsx`, `InstallSheet.tsx` | K |
| Bell → «notices» sheet | `Bell.tsx` | K (the U23 self-notification fix is ev-48) |
| SheetHost + 23 registered sheets (`weather, wait, cut, crates, parcels, crops, crop, jobs, job, tomorrow, done, notices, install, whatsnew, spray, spraycalc, product, store, crate, worker, invite, account, refused`) | `ds/SheetHost`, `sheets.ts` | K. Every sheet stays registered and addressable by URL; the redesign only changes which screen opens it |

### 1.2 Σήμερα (owner): `Today.tsx` (sections in on-screen order; y = top edge in px)

| # | Section (testid) | y | Verdict |
|---|---|---|---|
| 1 | Header: brand «Αλώνι», date, «Σήμερα», farm, bell, share | 0 | **R**: one line «Σήμερα · Κυρ 29 Νοε», farm below it, bell and share on the right. Drop the brand line (the app name is on the home-screen icon and in Άλλα → version). About −50 px |
| 2 | Install card (iPhone Safari only) | — | K |
| 3 | Saved confirmations (spray, harvest, job, observation + «SavedWhere») | — | K (the top of the page is the right place; queue item 8b) |
| 4 | Welcome / EmptyState (empty farm) | — | K |
| 5 | Hero «Το πιο σημαντικό σήμερα» (`urgent`) | 194 | **M→ Conditions card** as one line «Άγνωστη αναμονή · Ράχη › Δείτε γιατί». Same target as now: the `wait` sheet |
| 6 | Two big numbers (`today-numbers`): «Για κοπή σήμερα» + «Κλούβες 7 ημ.» with sparkline | 368 | first number **M→ Cut block headline**. «Κλούβες 7 ημ.» **N** → the new Παραγγελίες tab; the `crates/7` sheet still opens |
| 7 | Pair «Νέος ψεκασμός / Καταγραφή συγκομιδής» | 523 | K (Bora, 2026-11-28: no preference on the duplicated add buttons, so they stay) |
| 8 | «Κοπή σήμερα» (`cut-today`): held and unknown first, free rows folded behind «(πατήστε)», empty parcels | 611 | **R** (U21, ev-22): free rows first and open, each with its last harvest. Held rows → one row «5 σε αναμονή ›». Unknown waits are named in Conditions and in that row. Parcels «Χωρίς φύτευση» → one muted line |
| 9 | «Εργασίες» counts line + groups Καθυστερημένες / Σήμερα / Αύριο / Αργότερα / Έγιναν σήμερα | 1,452 | **R**: overdue and today open. Tomorrow and later → one row «Αύριο 2 · Αργότερα 2 ›» (`jobs` sheet). «Έγιναν σήμερα» **M** with #15 |
| 10 | «+ Ανάθεση δουλειάς» (`job-open`) | 2,187 | **R**: into the Jobs block header (y ≤ 1,000 after the redesign) |
| 11 | Weather strip (`weather-strip`): 4 tiles + 5 days + source | 2,253 | **M→ Conditions card** at the top: one line for today (max/min, wind with gust, rain), one row of 5 day chips, and the source/age line. The full tiles stay in the `weather` sheet (1 tap) |
| 12 | «Αύριο φεύγουν» board (`tomorrow`) | 2,575 | **N** from the Σήμερα body → Παραγγελίες tab. Σήμερα keeps one line in the Cut block: «Φεύγουν αύριο: λείπουν 48 κλούβες ›» (ev-25 reshaped, §5) |
| 13 | FAB «+» QuickAdd (spray, harvest, observation, job for tomorrow) | fixed | K (Bora's decision). Add bottom padding so it never covers a ring (ev-23) |
| 14 | KPI tiles: Χωράφια 7 · Καλλιέργειες 9 · Κλούβες 28 ημερών · Χωράφια χωρίς αναμονή | 3,352 | **N** from Σήμερα. The counts move to the Χωράφια and Φυτά list headers (same `parcels`/`crops` sheets). The 28-day crates move to the Παραγγελίες tab (`crates/28` sheet). This finishes ev-22 and closes is-6b-4 (a) |
| 15 | «Σήμερα έγιναν» (`today-who`, TodayDone) | 3,609 | **M** with #9 «Έγιναν σήμερα» → one list «Έγιναν σήμερα» inside the Jobs block (records and finished jobs together; each row opens the `done` sheet) |
| 16 | «Ιστορικό» row (`history-open`) → History (HarvestHistory, HarvestBreakdown, Sprays → SprayCorrection, SpraySheet) | 3,757 | K, as the last row of the Jobs block («Όλο το ιστορικό ›»). History stays the place for spray corrections (append-only) |
| 17 | «Φυτεύσεις: 12» (`today-counts`) | 3,823 | **N** → Φυτά list header |
| — | Forms opened from Σήμερα: SprayForm, HarvestForm, JobForm, ObservationForm, ShareCard | — | K (the form-level fixes are ev-40, ev-27, ev-48) |

### 1.3 Φυτά: `Crops.tsx`, `CropDetail.tsx`

| Item | Verdict |
|---|---|
| Crops list (search, «+ Νέα φύτευση», tiles with one chip, «Ημερολόγιο σεζόν» button at the foot), 1,305 px | K. Add a header line «9 καλλιέργειες · 12 φυτεύσεις ›» (`crops` sheet; this is where Σήμερα #14 and #17 go). Renaming the chip «Έτοιμο για κοπή» → «Χωρίς αναμονή» is ev-42 |
| SeasonCalendar | K (button at the list foot) |
| PlantingForm (+ PlantingSketchDraw) | K |
| CropDetail hero (icon, name, Latin name) | K |
| TapNum «Φυτείες N» + planting-source sheet | **N**: it duplicates the list right below it, and that list *is* the source |
| «Φυτείες» `<details>` per planting: sketch, FertPlanCard, 14-day weather grid | **R**: one compact row per planting (parcel, στρ., sown date, status, wait line). The row opens a planting sheet with the sketch, the fertiliser plan, the **14-day weather (collapsed)**, edit, archive and the edit trail |
| «Φυτεύσεις» list appended by `Crops.tsx` (edit, archive, EditTrail, wait line) | **M→** the planting row and sheet above: one list, one word (ev-47 glossary) |
| «Τελευταίος ψεκασμός» (PHI/REI read from the record) | **R**: directly under the plantings |
| CropPace, YearCompare, SeedCard | **M→** one «Ιστορικό καλλιέργειας» section (ar-3b fits in here) |
| CropTips, CropGuide buttons | **R**: two rows at the bottom |

### 1.4 Χωράφια: `Parcels.tsx`, `ParcelDetail.tsx`

| Item | Verdict |
|---|---|
| Parcels list (a single card list since is-10), 1,970 px | K. Header «7 χωράφια · 2 χωρίς αναμονή σήμερα ›». Mixed state «1 από 2 ελεύθερες» (ev-42) |
| ParcelForm (ParcelMap, ParcelWalk) | K |
| Detail: key facts (area, cut line, last spray) | **R**: add the REI line when it is active, the mixed state, and today's weather as one line. The separate «Καιρός σήμερα» heading and row go; their sheet stays |
| Sketch + planting tags | **R**: under Φυτείες (the sketch is the picture of the plantings) |
| Facts: topography, elevation, ΟΣΔΕ; KaekCard | **R**: last section, «Στοιχεία χωραφιού» |
| ParcelCut (Κοπή/καθαρισμός), FieldWorkCard (Λίπανση/Άρδευση) | **R**: a «Καταγραφές» section after the timeline |
| «Φυτείες» list | **R**: first after the key facts. A row opens the **crop page**. Today it opens CropTips, a dead end when the farmer wants to know how this planting is doing |
| «Τελευταίοι ψεκασμοί» (5) + «Χρονολόγιο» (TIMELINE_MAX) | **M**: one «Χρονολόγιο» whose spray lines name the crop (U14); first 10 shown, then «Όλο ›» |
| ParcelYield, WaterCard | **R**: after Καταγραφές |
| Analyses (AnalysisForm, AnalysisExplain), «Επεξεργασία», EditTrail | K at the bottom |

### 1.5 Άλλα: `More.tsx` (11 rows today; 10 without the Demo-only worker view)

| Row | Verdict |
|---|---|
| Αρχείο ψεκασμών (Register, RegisterPrint, LabelUseForm) | K as the first row. Add a count chip «N προς συμπλήρωση» (ar-2a) |
| Παραγγελίες και διαθέσιμες κλούβες (Orders) | **N** from Άλλα → the new **Παραγγελίες** tab |
| Αποθήκη (Stock: StoreStock, ProductForm, StockLots/StockForms, LabelUses → LabelUseForm → SignOff, ProductSheet), 7,491 px | **Split.** StoreStock (harvested crates in store) → Παραγγελίες tab. Products, label rows, sign-off and lots stay under Άλλα, with the row label «Σκευάσματα» (the glossary short form for φυτοπροστατευτικό). Fertilisers are in the same list and the glossary has no word for them, so add a line to `bekleyen_kararlar`; until it is answered, the row keeps the label «Αποθήκη» (rule 5). The route `#/…/stock` does not change |
| Προβολή εργάτη (Demo only) | K |
| Πελάτες (CustomerPage, NewCustomer) | **N** from Άλλα → Παραγγελίες tab |
| Ταμείο (Money, EntryForm, MoneyPrint) | K under Άλλα (used weekly, holds prices; keeping it out leaves Παραγγελίες a daily screen) |
| Εργάτες (Workers, InviteSheet, WorkerCard) | K |
| Εβδομαδιαία αναφορά (cx/WeeklyReport), Φωτογραφίες (Photos, DemoPhotos) | K |
| Πληροφορίες (Info, ErrorReport) | K |
| Ρυθμίσεις και σύνδεση (MoreSettings: SettingsBox, Readiness, GoLive, SignIn → CreateFarm, AccountSheet, Notifications, Backup, Demo loaders, developer) | K (is-9 already shortened it) |
| Language buttons + version line | K (Bora switches to Turkish himself) |

Result: Άλλα goes from 10 rows to **8** (without the Demo row), all used weekly or less often.

### 1.6 Worker: `WorkerApp.tsx` (one component, three internal tabs)

| Item | y | Verdict |
|---|---|---|
| Hindi review badge | — | K |
| Language: 4 big buttons | 0 | **R**: one button «EL ▾» that opens the same four choices (ev-26) |
| Title «Προβολή εργάτη» + bell | 344 | K |
| «Τα δεδομένα σας» notice (stays open until «Κατάλαβα») | 408 | **R**: first and blocking, but only until it is acknowledged; after that, one row at the bottom |
| Demo worker picker | 1,035 | K (Demo only) |
| «Ελεύθερες δουλειές» board | 1,236 | **R**: after the worker's own jobs. Card text «Ψεκασμός · Μαϊντανός · Λάκκα · Πέμ 26 Νοε», with the product second (ev-26) |
| RecurringToday, TomorrowNotes | 1,642 | **R**: after the free jobs |
| «Σημερινές δουλειές» (own jobs, groups, Έγινε / Δεν έγινε, lock chip) | 2,130 | **R**: first content after the header |
| «Έχουν γίνει» | 2,490 | **R**: folded row |
| Bottom tab bar Δουλειές / Συγκομιδή / Σημείωση | fixed | **N** as navigation. There is one screen; «Συγκομιδή» and «Σημείωση» become two big action buttons that open the existing forms full-screen, with «Επιστροφή» |
| «Έξοδος από την προβολή» (Demo) | — | K |

---

## 2. Target navigation

### Owner: 5 tabs

**Σήμερα · Φυτά · Χωράφια · Παραγγελίες · Άλλα**

- **Why a fifth tab, and why «Παραγγελίες».** Orders are daily work: every morning Bora tells the workers how many crates of each crop to cut (`PROJECT-HISTORY.md`; research #1). Today the loads are 2 taps away under a menu, and Σήμερα shows only tomorrow's board, 2,575 px down. Bora's keep-list for Σήμερα (weather, conditions, cuts, sprays, jobs) does **not** include orders, so the board cannot stay on Σήμερα. A tab gives the orders one home and lets Σήμερα keep a single line. «Παραγγελίες» is a glossary term. I avoided «Κλούβες» because a pending decision says the plural is not yet approved as a label.
- **Παραγγελίες tab, top to bottom:** Φεύγουν σήμερα / αύριο (the existing `tomorrowBoard` with its missing/covered chips; before 12:00 today comes first, as in ev-25) → Αποστολή ανά πελάτη (Orders) → Στην αποθήκη (StoreStock, oldest crates first) → Κλούβες 7 / 28 ημερών (the two numbers taken off Σήμερα, same sheets) → Πελάτες ›, Αντιστοίχιση ›. Later features land here, not on Σήμερα: the ar-1a/1b cut-list detail, ar-5b statements, ar-6a draft orders, ar-4b lot trace.
- `nav.ts`: add `'orders'` to `Tab`, `TABS_IN_ORDER`, `parseHash` and `savedState`. Old addresses keep working (`#/own/more`, `#/own/stock`).
- The worker never gets this tab. Worker accounts never render the owner nav (existing test); add one string test that the worker DOM contains no customer name and no price.

### Worker: one screen

No tab bar. One scrolling «Σήμερα» screen, top to bottom:

1. Header: name, bell, language «EL ▾».
2. The data notice, blocking, only until it is acknowledged.
3. **Μην μπείτε**: the fields under re-entry right now (from `reiLockJob`/`reiLockParcel`, signed labels only). An unknown REI says «άγνωστο», never «free».
4. **Οι δουλειές μου**: overdue and today, as big cards with the crop drawing, the field, the task, the dose (read-only, «ορίζεται από τον υπεύθυνο»), ✓ Έγινε / ✗ Δεν έγινε and the lock chip.
5. **Κοπή σήμερα** cards (ar-1c, shown when the owner has sent targets): crop drawing, big crate number, field. A tap opens the harvest counter with that planting already chosen.
6. Ελεύθερες δουλειές (the board), then Σημειώσεις για αύριο.
7. Έχουν γίνει (folded).
8. Fixed at the bottom: two 72 px buttons «Συγκομιδή» and «Σημείωση» (actions, not tabs).

---

## 3. The eight most frequent jobs: taps now → target

| # | Who | Job | Now (ac384f8 / evaluation at 682c32d) | Target | Design change that gets there |
|---|---|---|---|---|---|
| 1 | Owner | **Morning check**: weather, where nobody may enter, what can be cut, what leaves today, jobs | 0 taps, but **4,112 px**; weather at 2,253; REI absent; today's loads take 2 taps (Άλλα → Παραγγελίες) plus a scroll | 0 taps; Σήμερα **≤ 1,800 px**; Conditions card ends at **≤ 520 px**; loads shown as 1 line | Conditions card (weather line, 5-day row, REI lines, unknown-wait line, Μητρώο line); Cut block with free rows first and one loads line; Jobs block. KPI tiles and boards come out of the body (§4) |
| 2 | Owner | **Record a spray** | 7 taps + start-time picker + typing the lot quantity; form 2,660–3,452 px | **≤ 6 taps, 0 typing, 0 picker** (TECH-SPEC «Quick spray ≤ 6») | Plantings grouped by field; products with a signed label for the chosen crop listed first (ev-40); a «Χρήση 1,16 l» chip from the computed amount (ev-40); start chips «πριν 30′/1 ώ/2 ώ/3 ώ» (ev-27). The app still never picks the product or the dose |
| 3 | Owner | **Record a harvest** | 7 taps | **6 taps** | A «Κοπή» button on each free row of the Cut block opens HarvestForm with that planting already chosen (−1 tap). Worker and destination stay explicit choices (they are register fields, so no default) |
| 4 | Owner | **Assign a spray job** | scroll about 2 screens, then «+ Ανάθεση», planting, product, «ίδια με ετικέτα», worker, date **picker**, «Ανάθεση»: 6 taps + picker + scroll | **6 taps, 0 picker, 0 scroll** | «+ Ανάθεση» in the Jobs block header (y ≤ 1,000); date chips «Σήμερα · Αύριο · Μεθαύριο» + «Άλλη…» (the picker stays behind «Άλλη…»). The existing «ίδια με ετικέτα» button stays the only dose shortcut, and only for a signed single-value label |
| 5 | Owner | **What leaves today; is anything missing** | 2 taps + a 2,751 px page; Σήμερα shows only tomorrow | **0 taps** for the summary line, **1 tap** for the board | Loads line in the Cut block; Παραγγελίες tab |
| 6 | Owner | **Look at one crop or one field** (where it grows, waits, last spray, history) | Crop: 2 taps, 4,079 px, last spray at 3,447. Field: 2 taps, 4,876 px, timeline at 3,672 | 2 taps. Crop page **≤ 2,000 px**, last spray at **≤ 1,000 px**. Field page **≤ 2,800 px**, timeline at **≤ 1,200 px** | Reordered crop and parcel pages (§4.2, §4.3); one plantings list; weather grid collapsed; ΚΑΕΚ/ΟΣΔΕ last |
| 7 | Worker | **See my jobs and mark one done** | first own job at **2,130 px**; Έγινε + picker (≥ 3 taps on iOS) + Επιβεβαίωση | first own job at **≤ 450 px**; **3 taps** (Έγινε → «πριν 1 ώ» → Επιβεβαίωση) | Worker one screen (§2); start chips (ev-27). The end time stays «now»; the start is never pre-filled (the server requires it) |
| 8 | Worker | **Record a harvest** | «Συγκομιδή» tab + about 5 taps | **4 taps** from a cut card (card → +5 → +1 → Καταγραφή); 5 without a card | The ar-1c cut card opens the counter with the planting chosen; one shared crate counter (ev-48) |

Two secondary jobs I also checked:
- **Sign a missing label row.** Today: Άλλα → Αποθήκη → product (in a 7,491 px list) → «Χρήσεις ετικέτας» → row, about 5 taps and a long scroll. Target: **3 taps** from Σήμερα (unknown-wait line → «Δείτε γιατί» → «Ετικέτα του προϊόντος», ev-41), and the Σκευάσματα page at ≤ 3,500 px.
- **Report an observation.** The owner needs the FAB (2 taps), then kind, field and save; the worker needs 4 taps. This does not change, and both stay reachable from one screen.

---

## 4. Content order

### 4.1 Σήμερα (owner)

```
Header         Σήμερα · Κυρ 29 Νοε            [share] [bell]
               Κτήμα επίδειξης
(saved confirmation, install card: conditional)
┌ Συνθήκες σήμερα ──────────────────────────── › weather sheet
│ 3–17° · άνεμος 6 km/h, ριπές 14 · βροχή 0 mm
│ Κυρ 29 · Δευ 30 · Τρί 1 · Τετ 2 · Πέμ 3 (min–max, mm)   [one row]
│ Πηγή: Open-Meteo, 29 Νοε 05:10 (stale → bold)
│ ■ Επανείσοδος: Πευκάκια έως 30 Νοε 09:00        (ev-24, one per sprayed field)
│ ■ Άγνωστη αναμονή: Ράχη (Ρόκα), Ανατολικό (Πράσο) › wait sheet   (was the hero)
│ ■ Μητρώο: 3 εγγραφές χρειάζονται συμπλήρωση ›   (ar-2b, only when N>0)
└
[Νέος ψεκασμός] [Καταγραφή συγκομιδής]          (kept, Bora 2026-11-28)
┌ Κοπή σήμερα: 6 φυτεύσεις · 5 σε αναμονή ή άγνωστη
│ Free rows, OPEN: crop · field · last cut date · crates   [Κοπή]
│ 5 σε αναμονή ή άγνωστη αναμονή ›   (cut sheet: every held row with its date and source)
│ Μικρό Περιβόλι: χωρίς φύτευση     (one muted line for all empty fields)
│ Φεύγουν αύριο: λείπουν 48 κλούβες ›            (ev-25 reshaped → Παραγγελίες)
│ Κοπή ανά παραγγελία ›                          (ar-1a entry, later)
└
┌ Δουλειές                                 [+ Ανάθεση]
│ Καθυστερημένες 2 / Σήμερα n  (cards)
│ Αύριο 2 · Αργότερα 2 ›                    (jobs sheet)
│ Έγιναν σήμερα: one merged list (records + finished jobs) → done sheet
│ Όλο το ιστορικό ›
└
(FAB +)
```

- **What collapses:** held and unknown cut rows (the count stays visible, and unknown waits are also named under Συνθήκες), tomorrow's and later jobs, and the 5-day weather detail.
- **What moves:** the KPI tiles go to the list headers and to Παραγγελίες; «Κλούβες 7/28» go to Παραγγελίες; the «Αύριο φεύγουν» board goes to Παραγγελίες; «Φυτεύσεις: 12» goes to the Φυτά header.
- **What comes first:** the conditions, because the 5 a.m. question is «may anyone enter or spray today?».

Estimated height with the full-season Demo: header 120 + conditions 230 + button pair 90 + Cut block (6 free rows × 76 + 3 lines) ≈ 700 + Jobs ≈ 520 + margins ≈ **1,700 px**.

### 4.2 Crop page (Φυτά → crop)

1. Hero: icon, name, Latin name (as now, but smaller: ≤ 220 px).
2. **Status line**: «Για κοπή: 1 από 2 φυτεύσεις · επόμενη ελεύθερη 13 Δεκ» (from the same `plantingWait`; an unknown wait is named).
3. **Φυτεύσεις**, one list. Each row: field · στρ. · sown date · status · wait line · unsynced mark. A row opens the planting sheet: sketch, fertiliser plan, 14-day weather (collapsed), «Επεξεργασία», «Αρχειοθέτηση», edit trail.
4. **Τελευταίος ψεκασμός**: product, date, PHI/REI from the record; an unknown value says so.
5. **Ιστορικό καλλιέργειας**: harvest pace, this year vs last year, seed. ar-3b replaces this area with one 12-month strip, and ar-9a «Γιορτές» joins it.
6. Rows «Συμβουλές» and «Οδηγός καλλιέργειας».

### 4.3 Parcel page (Χωράφια → parcel)

1. Header + **key facts**: area · cut state («1 από 2 ελεύθερες» when mixed) · REI line when active · last spray · today's weather as one line (› sheet).
2. **Φυτεύσεις** rows (→ crop page), with the sketch and planting tags under them.
3. **Χρονολόγιο**, merged with «Τελευταίοι ψεκασμοί». Spray lines name the crop: «Αζοξυστροβίνη · Σπανάκι · REI/PHI…». 10 shown, then «Όλο ›».
4. **Καταγραφές**: Λίπανση/Άρδευση, Κοπή/καθαρισμός. The ar-7b observations-vs-forecast card goes here.
5. Απόδοση (ParcelYield), Νερό (WaterCard). ar-8a/8b go here.
6. **Στοιχεία χωραφιού**: topography, elevation, ΟΣΔΕ, ΚΑΕΚ; Αναλύσεις ›; Επεξεργασία ›; edit trail.

---

## 5. Queue conflicts, overlaps and order

### 5.1 Conflicts and overlaps

| Items | Problem | Proposal |
|---|---|---|
| **ev-22, ev-23, ev-24, ev-25, ar-2b, ar-1a** | Six items each add or move something on Σήμερα, all in `Today.tsx` (354 lines). Built one at a time, each adds a row or card, they conflict in the same file, and the page grows again. | Build the **Σήμερα skeleton** first (S1–S6 below): three blocks with fixed slots. Each item then fills a slot: ev-23, ev-24 and ar-2b go into Συνθήκες; ev-22, ev-25 and ar-1a go into Κοπή. Every PR must stay within the height budget (S0). |
| **ev-25 vs farmer feedback** | ev-25 puts a full «Σήμερα φεύγουν» board on Σήμερα. Orders are not on Bora's keep-list, and the board is about 770 px today. | Reshape ev-25: one line on Σήμερα, and the full board on the Παραγγελίες tab (same `tomorrowBoard`, same 12:00 switch). |
| **ev-23 «full weather section stays in place»** | Keeping both the new top line and the 300 px strip at 2,253 keeps the repetition Bora complained about. | Move the strip **into** the top card in compact form (today's line, a 5-day row, the source). Nothing is lost: the tiles and per-parcel source stay in the `weather` sheet. If the team prefers ev-23's literal wording, record this change in DECISIONS (delegated, «sorma»). |
| **is-6b-4** (bora-bekliyor) | Part (a) is answered by ev-22 (the plantings count stays). For part (c), Bora said on 2026-11-28 «no preference», so the buttons stay. Nothing is left to ask. | Close is-6b-4 as superseded by ev-22 and the 2026-11-28 answer, and remove its line from `bekleyen_kararlar`. |
| **ev-22 «Κλούβες 7 ημ.» caption** and **ev-50** (7-day line → bars on Σήμερα) | Both polish a number this plan moves off Σήμερα. | Do the caption fix and the bars **on the Παραγγελίες tab** (S7), and drop the Σήμερα part of ev-50. |
| **ev-42** (parcel chip, mixed state, page order, crop on spray line) | It touches the same files as the parcel-page reorder. | Split ev-42 into S12 (list: chip and mixed state) and S11 (page order and the crop name on timeline lines), with one owner. |
| **ev-26, ev-12 (done), ev-27, ar-1c, ev-48** | All touch the worker screen or the harvest counter. ar-1c's «στόχος 6 · κομμένες 2» needs the single counter from ev-48. | Order: ev-26 → S13b → ev-27 → ev-48 → ar-1c. |
| **ev-40 + ev-27** | Both edit `SprayForm.tsx` (200 lines). | One after the other, ev-40 first; never in parallel. |
| **ev-41** (why-sheet → product label) | It is the shortest path to signing a label, so it must point at the products screen after the Αποθήκη split. | Preferred: S8 keeps the `product` sheet id unchanged, so the order does not matter. Otherwise do ev-41 after S8. |
| **ar-3b, ar-9a, ar-10a** (crop page cards) | Each adds a card to a 4,079 px page. | After S9/S10. ar-3b **replaces** CropPace and YearCompare (so the page gets shorter); ar-9a joins the same section; ar-10a is one header row on the Φυτά list. |
| **ar-5b, ar-6a, ar-4b** | They need a home; today that would be Άλλα (more rows) or Πελάτες. | After S7, put them on the Παραγγελίες tab. ar-6a's open question («Κλούβες or Πελάτες?») matters less once both live in one tab: keep the question, but stop letting it block the work. |
| **ar-7b, ar-8a, ar-8b** (parcel cards) | They add cards to a 4,876 px page. | After S11, in «Καταγραφές» and «Νερό». |
| **ev-13** (UX bar test walks real screens) and **ev-53** (local ui-scan, including page heights) | Neither enforces a height budget. | Put a small **budget ratchet** (S0) first; ev-53 can reuse its measurement. |
| **ev-39** (real «Καιρός ›» button, heading order) | It touches the weather section that S2 replaces. | Fold the Σήμερα part into S2. |
| **ev-19, ev-47** (Greek wording) | New block titles need glossary terms (rule 5). | Not blocking. Any new term that is not in the glossary goes to `bekleyen_kararlar`, and the slice uses existing keys meanwhile. Candidate strings: «Συνθήκες σήμερα», «Δουλειές», «Σκευάσματα» (in the glossary ✔), «Μην μπείτε» (not in the glossary, so use «Επανείσοδος» ✔). |

### 5.2 Which design work comes before which feature

1. **S0** budget ratchet (it protects every slice after it).
2. **Σήμερα skeleton**, S1 → S6. It absorbs ev-22, ev-23, ev-24, ev-25 (reshaped) and the Σήμερα part of ev-39. Then **ar-2b** and the **ar-1a** entry row.
3. **Παραγγελίες tab** (S7). Then the ar-1a/1b detail, ar-5a/5b, ar-6a, ar-4b and ev-50 (moved).
4. **Σκευάσματα** (S8), then ev-41.
5. **Crop page** S9 → S10, then ar-3a/3b, ar-9a, ar-10a.
6. **Parcel page** S11 (+ S12 = the list part of ev-42), then ar-7a/7b, ar-8a/8b.
7. **Worker**: ev-26 → S13b → ev-27 → ev-48 → ar-1c (ar-1b then sends the targets).
8. **Forms**: ev-40 → S15 (harvest from a cut row) → S16 (job date chips).

These do not depend on this plan and can run at any time: ev-14…ev-18, ev-20, ev-21, ev-28, ev-31…ev-35, ev-43, ev-44, ev-45, ev-49, ev-51, ev-52, ev-54, q-2.

---

## 6. One-PR slices

Each slice is ≤ 450 changed lines, starts with a red test, and has 375 px before/after shots; the Demo-leak and glossary rules apply as for the queue. All heights are Chromium 375×812 with the full-season Demo, measured by S0's script. «Reachable» means an e2e test opens the moved item from its new place.

| Slice | Content | ≈ lines | Done-check (measurable) | Absorbs |
|---|---|---|---|---|
| **S0** Screen budget ratchet | An e2e test records `scrollHeight` and named section offsets for Σήμερα, the crop page (Σπανάκι), the parcel page (Πευκάκια), worker home (Νίκος), Άλλα and Αποθήκη, into a committed JSON. It fails on > 2 % growth. Budgets only go down (raising one needs a DECISIONS line) | 200 | Test runs in `check`. Baseline 4,112 / 4,079 / 4,876 / 3,204 / 1,417 / 7,491 | part of ev-13/ev-53 |
| **S1** Σήμερα: KPI tiles out | Remove the 4 KPI tiles and «Φυτεύσεις: N». The Φυτά and Χωράφια list headers get count lines that open the existing `crops` / `parcels` sheets. The `crates/28` sheet opens from the 7-day number | 250 | Σήμερα ≤ **3,800 px**; the text «Χωράφια χωρίς αναμονή» is gone from Σήμερα; the `parcels`, `crops` and `crates/28` sheets each open in ≤ 2 taps from the bar | ev-22 (part 1), closes is-6b-4 (a) |
| **S2** Σήμερα: Συνθήκες card | Header on one line; today's weather, the 5-day row and the source at the top; the hero becomes an unknown-wait line; the full strip leaves the body (the sheet keeps the tiles); a real `button` «Καιρός ›»; bottom padding for the FAB | 300 | Weather line top ≤ **200 px**; card bottom ≤ **520 px**; Σήμερα ≤ **3,400 px**; source/age line present; the `wait` sheet opens from the unknown line | ev-23, ev-39 (Σήμερα part) |
| **S3** Re-entry lines | One line per field under REI, from `reiLockParcel`, signed labels only. An unknown REI shows «άγνωστο» | 120 | Demo with a spray today: one «Επανείσοδος … έως …» line per sprayed field inside the card (y ≤ 520); no line when nothing was sprayed; an unknown REI is never shown as free (unit + e2e) | ev-24 |
| **S4** Κοπή block | Merge the headline number into the block. Free rows first and open, with last cut date and crates. Held and unknown → one row with the count, opening the `cut` sheet. Empty fields → one line | 300 | Cut block ≤ **750 px**; the «for cut» count appears exactly once on Σήμερα; the held and unknown count is visible; existing PHI tests unchanged; Σήμερα ≤ **2,700 px** | ev-22 (part 2), U21 |
| **S5** Δουλειές block | Overdue and today shown. Tomorrow and later → one row opening the `jobs` sheet. «Έγιναν σήμερα» becomes one merged list. «+ Ανάθεση» in the block header. «Όλο το ιστορικό ›» last | 250 | Σήμερα ≤ **1,900 px**; `job-open` top ≤ **1,000 px**; one «Έγιναν σήμερα» heading; every job still opens in ≤ 1 tap from the sheet | U3 remainder |
| **S6** Loads line | A line «Φεύγουν σήμερα/αύριο: λείπουν N ›» in the Cut block (12:00 switch). The board leaves the Σήμερα body and stays reachable from the `tomorrow` sheet and Παραγγελίες | 150 | Line height ≤ 72 px; Σήμερα ≤ **1,800 px**; board reachable in 1 tap; held plantings never counted as supply (existing test) | ev-25 (reshaped) |
| **S7** Παραγγελίες tab | An `orders` tab (nav.ts, App.tsx, hash, saved state). The hub holds the board, Orders, StoreStock, crates 7/28 and a Πελάτες row. Άλλα loses the Orders and Customers rows. Old hashes still work | 380 | Today's orders reachable in **1 tap** (was 2); Άλλα rows 10 → **8**; the worker DOM has no nav and no customer or price strings (test); `#/own/more` and `#/own/stock` still load | ev-50 (moved), ev-22 caption |
| **S8** Σκευάσματα | Stock screen without StoreStock. Compact product card: name, registration number, label-state chip, stock balance; details in the `product` sheet. Filters on top. Row label per the glossary decision | 300 | Αποθήκη/Σκευάσματα page ≤ **3,500 px** (from 7,491); label sign-off from the Σήμερα unknown-wait line in ≤ **3 taps** once ev-41 lands; `product` sheet id unchanged | — |
| **S9** Crop page, part 1 | One Φυτεύσεις list (CropDetail's list and Crops.tsx's list merged). Planting sheet with sketch, fertiliser plan, weather (collapsed), edit, archive and trail. Status line. Last spray under the list. TapNum duplicate removed | 350 | Σπανάκι page ≤ **2,300 px**; the «Φυτείες»/«Φυτεύσεις» heading appears once; last spray top ≤ **1,000 px**; edit and archive reachable in ≤ 2 taps | U19 (crop page part) |
| **S10** Crop page, part 2 | An «Ιστορικό καλλιέργειας» section (pace, year compare, seed); tips and guide as rows | 200 | Σπανάκι page ≤ **2,000 px** | prepares ar-3b |
| **S11** Parcel page | Order as in §4.3. Φυτεύσεις rows open the crop page. The timeline is merged with the last sprays and names the crop. ΚΑΕΚ/ΟΣΔΕ last | 350 | Πευκάκια ≤ **2,800 px**; Φυτεύσεις top ≤ **450 px**; Χρονολόγιο top ≤ **1,200 px**; ΚΑΕΚ is the last card before Αναλύσεις; every spray line contains a crop name | ev-42 (page part), U14 |
| **S12** Parcels list | Mixed state «1 από 2 ελεύθερες»; chip «Χωρίς αναμονή» (el/tr/en/hi) | 150 | Demo Μεγάλος Κάμπος shows «1 από 2»; no «Έτοιμο για κοπή» string left | ev-42 (list part) |
| **S13a** Worker order + cards | ev-26 as queued: order, free-job text, language button, bar not covering content | 150 | First own job top ≤ **1,000 px**; a free card shows type · crop · field · day | ev-26 |
| **S13b** Worker one screen | Tabs removed. A Μην μπείτε block. The data notice comes first, only until acknowledged. Συγκομιδή / Σημείωση become action buttons that open the forms, with «Επιστροφή» | 350 | First own job top ≤ **450 px**; worker home ≤ **2,000 px**; 0 tab bars in `worker-app`; harvest and observation each ≤ 1 tap from home; all controls ≥ 72 px (ev-12 test green) | U6, U25 |
| **S14** Start chips | ev-27 as queued | 120 | Worker «done» = **3 taps** (an e2e test counts the clicks); owner spray start without the picker | ev-27 |
| **S15** Harvest from a cut row | «Κοπή» on a free Cut-block row opens HarvestForm with the planting chosen; held, unknown and planned rows have no such button | 150 | Owner harvest **6 taps** (e2e click count; was 7); no harvest entry point on a held, unknown or planned planting (test) | — |
| **S16** Job date chips | «Σήμερα · Αύριο · Μεθαύριο · Άλλη…» in JobForm; the picker only behind «Άλλη…» | 120 | Assign a job in **6 taps with 0 pickers** from Σήμερα; the dose is still typed or set with the existing «ίδια με ετικέτα» (signed single value only; existing test) | — |

> Superseded in part (note added 2026-12-10): the block order in the S13b row of the table above (data notice first) was replaced by the hata-65 order (the re-entry block «Επανείσοδος» first, then the data notice), written into PLAN §8 #30 in #1237. The row is kept as the original council text.

Total: 17 slices, roughly 4,000 changed lines. S0–S7 (about 1,950 lines) deliver the Σήμερα and navigation change Bora asked for, so they go first.

**What to show Bora after S6** (Turkish summary, Greek screen names): Σήμερα tek ekrana yakın (4.112 px → ≤ 1.800 px); hava en üstte; «Επανείσοδος» satırı; kesilecekler önce; siparişler tek satır. After S7: «Παραγγελίες» yeni sekme. Ask one question only if the team wants it: may «Σκευάσματα» replace «Αποθήκη»? (The glossary has no word for fertilisers.)
