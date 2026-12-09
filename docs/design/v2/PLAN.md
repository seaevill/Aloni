# Aloni design v2: the agreed plan (2026-11-28)

Status: team proposal, shown to Bora screen by screen. Bora's words, recorded verbatim: 2026-11-28 night (chat): «time for design and interface changes; modern and more realistic, inspired by good apps; gradually; features and ease of use too; even the smallest detail is big for me». 2026-11-29 (chat), asked whether the team may apply the plan's decisions without asking him: **«Her ekranı önce bana gösterin»** (show me every screen first). Asked to approve a 09:00 (Athens) design review every morning and a before/after list every evening at 19:00: **«Onaylıyorum»**. So every slice with a visible change is built and reviewed, then shown to Bora as a preview PR and merged only after his answer (§7 rule 8, `docs/autopilot/YONETICI.md` «Preview»). The «decisions» in §2 are the team's proposals, not settled choices. Hard stops are unchanged (SQL/production, money, customer contact, label/dose/[SET] values). Farmer feedback of 2026-11-27 (Σήμερα too long and repetitive, `docs/wiki/owner-preferences.md`) is the first target.

Inputs, measured on main ac384f8 (2026-11-28), kept verbatim in this folder:
- `council/1-visual.md`: visual review and «Design system v2» (tokens, components, 16-step migration).
- `council/2-flows.md`: flows and information architecture (navigation, content order, tap counts, slices S0–S16).
- `council/3-details.md`: 90 detail findings in 11 one-PR batches; `council/details-shots/`: 10 key screenshots.
- `mockup/mockup-v2.html` (+ `mockup-v2.css`, split out of the original single file only to stay under the 450-line PR gate) and its renders `mockup/mockup-v2-*.png` (Σήμερα, crop page, parcel page, worker; one dark render).

Where they landed (2026-11-29, all based on main ac384f8 or later, docs only): #699 (visual report + renders), #701 (flows report), #702 (details report, shots, mockup stylesheet), #703 (mockup HTML); queue: #704 (dv/dt items), #705 (order, superseded items, Bora's questions), #706 (ar-* move, merged last).

Paths inside the reports point at the council's scratchpad (`current/…`, `m/…`, `details-shots/…`); the copies here are the record. This plan wins where it differs from a report.

## 1. Direction in one paragraph

Calm surface, loud facts. About 90 % of every screen is paper, white and ink; colour appears only for status and for one brand green. Records are inset grouped lists, numbers are tiles, places start from the sketch. Σήμερα answers only «what do I do now?»; one fact has one home; daily things first, yearly and administrative things last. Sun and gloves first: text ≥ 7:1, targets ≥ 56 px (owner) and ≥ 72 px (worker), borders and fills instead of shadows. Nothing is deleted: «remove» always means «moved, and reachable from its new place» (an e2e test proves it). The safety rules do not change.

## 2. Where the reports disagree, and what the team proposes (each shown to Bora as a preview before it is merged)

| # | Question | Visual (1) | Flows (2) | Details (3) | Decision and why |
|---|---|---|---|---|---|
| 1 | Owner tabs | 4 (Σήμερα, Φυτά, Χωράφια, Άλλα) | 5, adds Παραγγελίες | – | **Proposal: 5 tabs** (not decided: Bora sees it as a preview in dv-11 and answers). Orders are daily work (Bora tells the workers every morning how many crates to cut), they are not on Bora's Σήμερα keep-list, and a tab lets Σήμερα keep one line. «Παραγγελίες» is a glossary term. |
| 2 | Σήμερα order | weather → hero CTA → cuts → «Μην μπείτε» → jobs → tomorrow | Συνθήκες card (weather + re-entry + unknown waits + Μητρώο) → button pair → Κοπή (+ loads line) → Δουλειές | – | **Flows' order.** Re-entry and unknown waits are conditions; the 5 a.m. question is «may anyone enter or spray today?». The visual report's tile style is used inside the card and in the weather sheet. |
| 3 | Weather on Σήμερα | 4 tiles + 5-day strip at the top | one line + 5 day chips + source in the card; tiles in the sheet | – | **Flows.** The height budget (≤ 1,800 px) does not fit tiles. Today the `weather` sheet shows only 3 of Σήμερα's 4 values: Υγρασία (humidity) exists only on Σήμερα (`Today.tsx:84`). dv-7 first adds Υγρασία to the sheet (an e2e test opens the sheet and finds it), and only then takes the strip off Σήμερα; dv-16 turns the sheet's 4 values into tiles. No value is lost. |
| 4 | Hero / lime | one lime CTA on Σήμερα | hero becomes an unknown-wait line | – | **No hero CTA.** The button pair stays (Bora, 2026-11-28) as two equal secondary buttons whose labels equal the form titles (details #47, #49). Two primaries would break «one primary per view», and picking one would override Bora's «no preference». Lime is kept for count badges and the selected part of a sketch. |
| 5 | Page header | one sticky app bar, forest band retired | – | band + «Επιστροφή» on every non-tab screen | **App bar (visual)**, one component on every screen; details' goal (same header everywhere, #37) is met by it. Back = chevron icon + the parent's on-screen name, «Επιστροφή» where the parent has none. |
| 6 | Font | system stack; Commissioner only in the wordmark | – | – | **System stack** (native Greek, −83 kB). Team proposal, shown in dv-4's preview. |
| 7 | Dark mode | optional, phase 2 | – | needs Bora (#90) | Tokens carry the dark values but the theme stays **off** until Bora answers (dt-11). «Φως ημέρας» stays the outdoor answer. |
| 8 | Worker screen | reordered, language as one row | one screen, no tab bar, two 72 px action buttons | tray width, bell count, order fixes | **Flows' one screen**, with the visual order and the details fixes (dv-22, dt-10). |
| 9 | «Μην μπείτε» | used as a block title | used for the worker block | – | Not in the glossary: slices use «Επανείσοδος» (glossary) until Bora answers (dt-11). |
| 10 | Splash logo | slice 6 | – | batch 1 (#86) | **dt-1** (it is a one-line fix and the most visible «unfinished» sign); queue item ev-20 is folded into it. |
| 11 | Tab label «Φυτά» vs glossary «Καλλιέργειες» | – | – | needs Bora (#3) | Keep «Φυτά» until Bora answers (dt-11); a short label also helps five tabs fit at 320 px. |

## 3. Design system v2 (summary; full spec in `council/1-visual.md` §2–3)

**Colour (light).** `--c-bg #F4F3EE` · `--c-surface #FFFFFF` · `--c-surface-2 #ECEBE4` · `--c-ink #14201A` (15.1:1 on bg) · `--c-ink-2 #3A463F` (8.9:1; no lighter text token) · `--c-line #DEDCD2` (decorative) · `--c-line-strong #7D8379` (inputs, ≥ 3:1) · `--c-brand #1E5236` (white on it 9.1:1) · `--c-brand-tint #E3EFDE` · `--c-accent #D5F36B` (lime, never text, always with ink) · focus: 2 px ink ring + 2 px white offset.

**Status pairs** (fill / ink, all ≥ 7:1, each with one icon and one meaning): free `#E4F2CC/#173F22` sickle · hold `#FBE4DC/#6E1708` hourglass · blocked `#7A1A0C/#FFFFFF` lock · warn/unsigned `#FFEDC2/#432C00` clock / pen-off · frost `#E1ECFA/#0A2C52` snowflake (signed rule only) · unknown white + 2 px dashed line-strong / `#2D3A32` question · neutral `#EEEDE6/#2D3A32` info. Red + lock means «do not harvest / do not enter» only; shortages and to-dos are `warn` (details #57).

**Dark (off until dt-11).** bg `#0F1612`, surface `#18211B`, ink `#EEF1EA`, ink-2 `#BFC8BE`, line `#2C362F`, primary lime `#CDEB6A` with ink `#0F1612`; hold `#3A140C/#FFD9CC`, warn `#33260A/#FFE7A8`, free `#17301C/#D4F0B0`.

**Type.** Stack `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Noto Sans", system-ui, sans-serif` (Hindi: `"Noto Sans Devanagari", "Kohinoor Devanagari"` first). Scale in rem: display 34/40 700 · title 28/34 700 · h2 20/26 600 · row 17/22 600 · body 16/22 400 · meta 14/20 500. Nothing below 14 px, nothing above 700. `tabular-nums` on every number; number and unit joined with U+00A0, unit one step smaller in ink-2; ranges «3–17 °C»; decimal comma, thousands dot. Sentence case, no all-caps, no JS case conversion; `hyphens:manual` on names, buttons, tabs and chips (details #36).

**Spacing** `--s-1 4 · --s-2 8 · --s-3 12 · --s-4 16 · --s-5 20 · --s-6 24 · --s-8 32 · --s-10 40` px, nothing else (gutter 16, card padding 16, row 12/16, 24 between groups). **Radii** 8 / 12 (buttons, inputs, tiles) / 16 (cards, lists) / 24 (sheet top) / full (chips). **Elevation** 0 flat · 1 card = 1 px line border, no shadow · 2 floating = hairline for bars, `0 8px 24px rgba(20,32,26,.16)` for sheets and toasts; sun mode removes shadows. **Motion** 120 / 200 / 280 ms, `cubic-bezier(.2,.8,.2,1)`; no loops, pulses, shimmer or parallax; reduced motion keeps ≤ 120 ms fades. **Icons** one set, 24 px grid, 1.75 px stroke, 16/20/24 px; status glyphs are never buttons; no emoji or text glyphs («✓ ✗ ＋ ▼ 🔒») in UI strings. **Illustration** crop drawings 32 px in rows, 44 px beside the crop name, 120 px only in empty states; decorative, never a status.

**Components** (`council/1-visual.md` §3): app bar (sticky 52 px, large title collapses, ≤ 2 icon actions) · tab bar (one selection signal: brand pill; one-line 14/600 labels) · card (never nested) · grouped list and row (≥ 56 px, 72 for workers; whole row one target) · stat tile (label, value, «σύνολο 7 ημερών», 7 bars only) · filter chip (44 px owner, 72 worker; selected = brand fill + check icon) · buttons (primary 56/72 px, one per view; secondary; tertiary; destructive + confirmation) · form field (label above, unit inside, «Δεν ξέρω» as a 56 px switch row) · sheet (handle, focusable body, sticky action bar) · toast (ink, optional «Αναίρεση», 4/6 s) · Demo strip (36 px, collapses into an app-bar chip on scroll, never dismissable) · offline line (neutral, no red) · sync status in the app-bar subtitle. States: empty = illustration + headline + one sentence + one button; unknown = «άγνωστο» (never 0, «—» or blank); loading = nothing for 300 ms, then a static «Φόρτωση…» block; error = inline `warn` with one action, input kept.

## 4. Target navigation

**Owner, 5 tabs (proposal, preview in dv-11):** Σήμερα · Φυτά · Χωράφια · Παραγγελίες · Άλλα. Columns are sized by their label (`flex: 1 1 auto`, hit area ≥ 56 px); dv-14 measures 320 px and 375 px: if any label wraps or is cut, the slice stops and asks for a short label (rule 5). Old addresses keep working (`#/own/more`, `#/own/stock`, every sheet URL).
- **Παραγγελίες** (dv-11): Φεύγουν σήμερα/αύριο board (12:00 switch) → Αποστολή ανά πελάτη → Στην αποθήκη (StoreStock, oldest first) → Κλούβες 7/28 ημερών (same sheets) → Πελάτες ›, Αντιστοίχιση ›. Later order features land here (ar-1a/1b detail, ar-5b, ar-6a, ar-4b).
- **Άλλα** goes from 10 rows to 8: Αρχείο ψεκασμών (with a «N προς συμπλήρωση» chip once ar-2a lands) · Αποθήκη (products, label rows, sign-off, lots; the label «Σκευάσματα» waits for dt-11) · Ταμείο · Εργάτες · Εβδομαδιαία αναφορά · Φωτογραφίες · Πληροφορίες · Ρυθμίσεις και σύνδεση (+ language, version; the Demo-only «Προβολή εργάτη» row moves into Ρυθμίσεις). Workers never get the Παραγγελίες tab.
- **Worker: one screen**, no tab bar, never the owner nav, no customer names or prices (test). Order: header (name, bell, language «EL ▾») → Επανείσοδος (fields under REI now, signed labels only; unknown = «άγνωστο»; always right under the header, hata-65) → data notice (open card under the re-entry block only until «Κατάλαβα», then a row at the bottom; dv-22 #1214, DECISIONS 2026-12-09) → Οι δουλειές μου (overdue and today, 72 px cards, dose read-only) → Κοπή σήμερα cards (ar-1c, when targets exist) → Ελεύθερες δουλειές → Σημειώσεις για αύριο → Έχουν γίνει (folded, newest first) → fixed bottom: two 72 px buttons «Συγκομιδή» and «Παρατήρηση» that open the existing forms.

## 5. Screen content orders

**Σήμερα (owner)**, top to bottom: app bar «Σήμερα · Κυρ 29 Νοε» with farm, share, bell → conditional saved confirmation / install card → **Συνθήκες** card (title key from the glossary until dt-11): today's min–max, wind with gust, rain; one row of 5 day chips; source and age line (stale = bold); one Επανείσοδος line per sprayed field (ev-24); unknown-wait line › `wait` sheet; Μητρώο line when N > 0 (ar-2b) → button pair «Νέος ψεκασμός» / «Καταγραφή συγκομιδής» → **Κοπή σήμερα** block: free rows first and open (crop · field · last cut · crates, later a «Κοπή» button, dv-24); one row «N σε αναμονή ή άγνωστη αναμονή ›» (count always visible); one muted line for empty fields; loads line «Φεύγουν σήμερα/αύριο: λείπουν N ›» → **Δουλειές** block with «+ Ανάθεση» in its header: overdue and today as cards; «Αύριο N · Αργότερα N ›»; one merged «Έγιναν σήμερα» list; «Όλο το ιστορικό ›» → FAB with bottom clearance. Out of the body (still reachable): KPI tiles → list headers and Παραγγελίες; «Κλούβες 7/28» → Παραγγελίες; tomorrow board → Παραγγελίες; «Φυτεύσεις: N» → Φυτά header.

**Crop page:** compact header (44 px drawing beside the name, Latin name 14 italic) → status line «Για κοπή: 1 από 2 φυτεύσεις · επόμενη ελεύθερη 13 Δεκ» → one Φυτεύσεις list (row → planting sheet: sketch, fertiliser plan, 14-day weather collapsed, edit, archive, trail) → Τελευταίος ψεκασμός → Ιστορικό καλλιέργειας (pace, year compare, seed; ar-3b, ar-9a join here) → rows Συμβουλές, Οδηγός καλλιέργειας.

**Parcel page:** sketch as the page header with crop labels → key facts (area, cut state «1 από 2 ελεύθερες», REI line when active, last spray, today's weather line ›) → Φυτεύσεις rows (→ crop page) → Χρονολόγιο merged with the last sprays, each spray line names the crop, 10 then «Όλο ›» → Καταγραφές (Λίπανση/Άρδευση, Κοπή/καθαρισμός; ar-7b) → Απόδοση, Νερό (ar-8a/8b) → Στοιχεία χωραφιού (topography, elevation, ΟΣΔΕ, ΚΑΕΚ; «άγνωστο», never «—») → Αναλύσεις ›, Επεξεργασία ›, edit trail.

## 6. Measurable targets (Chromium 375×812, full-season Demo, measured by dv-1)

| Screen / job | 2026-11-28 (ac384f8) | Target | Slice |
|---|---|---|---|
| Σήμερα height | 4,112 px | **≤ 1,800 px**; Συνθήκες card bottom ≤ 520 px; `job-open` top ≤ 1,000 px | dv-6 … dv-10 |
| Crop page (Σπανάκι) | 4,079 px | ≤ 2,000 px; last spray top ≤ 1,000 px | dv-18, dv-19 |
| Parcel page (Πευκάκια) | 4,876 px | ≤ 2,800 px; Φυτεύσεις top ≤ 450; Χρονολόγιο top ≤ 1,200 | dv-20 |
| Αποθήκη | 7,491 px | ≤ 3,500 px | dv-17 |
| Worker home (Νίκος) | 3,204 px; first own job at 2,130 | ≤ 2,000 px; first own job ≤ 450 px | ev-26, dv-22 |
| Morning check (owner) | 0 taps, 5 screens | 0 taps, ≤ 2.2 screens | dv-6 … dv-10 |
| Today's loads | 2 taps + 2,751 px page | 0 taps for the line, 1 tap for the board | dv-10, dv-11 |
| Record a spray | 7 taps + picker + typing | ≤ 6 taps, 0 typing, 0 picker | ev-40, ev-27 |
| Record a harvest (owner) | 7 taps | 6 taps | dv-24 |
| Assign a job | 6 taps + picker + scroll | 6 taps, 0 picker, 0 scroll | dv-9, dv-25 |
| Worker «Έγινε» | Έγινε + picker + confirm | 3 taps | ev-27 |
| Worker harvest | tab + about 5 taps | 4 taps from a cut card | ar-1c |
| Sign a missing label row | about 5 taps + long scroll | 3 taps from Σήμερα | ev-41, dv-17 |

A budget may only go down; raising one needs a dated line in `docs/DECISIONS.md`.

## 7. Rules for every slice

1. One slice = one PR ≤ 450 changed lines (`scripts/pr-size.sh`); split as `<id>a`/`<id>b` when it would not fit.
2. Red test first (layout, height, reachability or string test), then the change.
3. Before/after PNGs at 375 px (and 320 px for text-heavy screens) in `docs/design/v2/shots/` named `<id>-<screen>-before.png` / `-after.png`; the PR body links them.
4. Greek text follows `docs/i18n/glossary-el.md` (rule 5): no invented term; a missing one goes to `bekleyen_kararlar` and the slice uses an existing key meanwhile. el/tr/en (and hi on worker screens) stay in sync.
5. No test is loosened, skipped or deleted; moved content keeps its old test and gains a reachability test from its new home. Zero feature loss.
6. Visual only unless the item says otherwise: no data, rule, label, dose or SQL change; Demo data stays fictional and in the Demo farm.
7. The height budget (dv-1) and the style guards (dv-2) must stay green; each `*-v2.css` file is deleted when it empties.
8. **Preview first (Bora, 2026-11-29: «Her ekranı önce bana gösterin»).** Every item with `"gosterim": true` (all but dv-1 and dt-11) is built, bekçi-reviewed and CI-green, then opened as an «[Önizleme]» PR with the before/after images, and merged only after `gorsel_onay` carries Bora's answer (`docs/autopilot/YONETICI.md` «Preview»). If he asks for changes, his words go into the item's `not` and it returns to the queue.

## 8. Ordered slice list (queue ids in `takimlar/aloni-gelistirme/durum.json`)

Before these: the open P1 safety/data items (ev-14, ev-15, ev-24, ev-26, ev-27, ev-28; ev-8, ev-29, ev-30 wait for Bora/the agronomist) and ar-2a, ar-2b (Μητρώο for 2027-01-01). After these: the remaining ev P2/P3 items, then the other ar-* features, built on the new components.

| Order | Id | Slice | Absorbs | ≈ lines |
|---|---|---|---|---|
| 1 | dv-1 | Screen-height ratchet (CI guard, committed budgets) | flows S0 | 200 |
| 2 | dv-2 | Style guards: tokens/sizes over all CSS, duplicate custom properties, usage contrast ≥ 7:1; fixes UI-01/02/05 | visual 1 | 300 |
| 3 | dv-3 | Tokens v2 (additive) + 22 duplicate tokens removed | visual 2, ev-44 | 200 |
| 4 | dv-4 | Type: system stack, scale, weight ≤ 700, tabular numbers | visual 3 | 250 |
| 5 | dv-5 | Base elements: focus ring, link/button colour, icon stroke, glyphs out of strings, heading order | visual 4, ev-39 (base) | 200 |
| 6 | dv-6 | Σήμερα: KPI tiles out, counts to list headers | S1, ev-22 (1), is-6b-4 | 250 |
| 7 | dv-7 | Σήμερα: Συνθήκες card (weather, re-entry, unknown waits, Μητρώο lines) | S2, ev-23, ev-39 (Σήμερα) | 300 |
| 8 | dv-8 | Σήμερα: Κοπή block | S4, ev-22 (2) | 300 |
| 9 | dv-9 | Σήμερα: Δουλειές block | S5 | 250 |
| 10 | dv-10 | Σήμερα: loads line | S6, ev-25 (Σήμερα part) | 150 |
| 11 | dv-11 | Παραγγελίες tab (5 tabs) | S7, ev-25 (board), ev-50 (bars), ev-22 (caption) | 380 |
| 12 | dt-1 | Things that look broken | details 1, ev-20 | 60 |
| 13 | dv-12 | Card, grouped list, row; Άλλα first | visual 5 | 350 |
| 14 | dt-2 | Greek wording pass | details 2, ev-19, ev-47 | 350 |
| 15 | dv-13 | App bar + large title on the tab screens; Demo strip under it | visual 6, ev-50 (768 px) | 400 |
| 16 | dt-4 | The same header on every other screen | details 4 | 250 |
| 17 | dv-14 | Tab bar: one signal, one-line labels, 5 columns | visual 7 | 150 |
| 18 | dt-3 | Numbers and dates, one format | details 3 | 300 |
| 19 | dv-15 | Buttons, chips, fields; harvest form first | visual 8 | 420 |
| 20 | dt-5 | Forms that feel native | details 5 | 250 |
| 21 | dv-16 | Stat tile (7 bars) and weather sheet tiles | visual 9 | 300 |
| 22 | dt-6 | Icons mean one thing | details 6 | 200 |
| 23 | dv-17 | Αποθήκη (products) without StoreStock, compact product card | S8 | 300 |
| 24 | dv-18 | Crop page 1: one Φυτεύσεις list, planting sheet, last spray | S9, visual 11 | 350 |
| 25 | dv-19 | Crop page 2: Ιστορικό καλλιέργειας, rows | S10 | 200 |
| 26 | dt-7 | Layout tidy | details 7 | 200 |
| 27 | dv-20 | Parcel page order | S11, visual 12, ev-42 (page) | 400 |
| 28 | dv-21 | Φυτά and Χωράφια lists | S12, visual 14, ev-42 (list) | 350 |
| 29 | dt-8 | Empty, loading, offline | details 8 | 250 |
| 30 | dv-22 | Worker one screen | S13b, visual 13 | 400 |
| 31 | dt-10 | Worker polish (#49, #87) | details 10 | 120 |
| 32 | dv-23 | Sheets, toast, banners, sync line | visual 15 | 300 |
| 33 | dt-9 | PWA identity (#81, #83–85) | details 9 | 150 |
| 34 | dv-24 | Harvest from a cut row | S15 | 150 |
| 35 | dv-25 | Job date chips | S16 | 120 |
| 36 | dv-26 | Αρχείο ψεκασμών screen on the new components | visual 16 | ≤ 450 |
| 37 | dv-27 | Ταμείο and Πελάτες screens | visual 16 | ≤ 450 |
| 38 | dv-28 | Ρυθμίσεις, Εργάτες, Πληροφορίες, Ημερολόγιο σεζόν; empty `*-v2.css` deleted | visual 16 | ≤ 450 |
| – | dt-11 | Glossary and owner choices (waits for Bora) | details 11 | 60 |

Flows S3 is ev-24, S13a is ev-26 and S14 is ev-27, as already queued. The daily design review (`docs/autopilot/YONETICI.md`) may change the order of dv-*/dt-* items, never their scope, and keeps these dependencies: dv-1 first; dv-2 before any visual slice; dv-3 → dv-4 → dv-5 before the components; dv-6 → dv-10 in order; dv-10 → dv-11 → dv-17; dv-12 before dv-13; dv-13 → dt-4; ev-26 → dv-22 → dt-10; ev-27 before dv-22's harvest buttons; dv-8 → dv-24; dt-2 after dv-5.

## 9. Questions for Bora (one item, dt-11; nothing else waits on him)

Glossary: «Φυτά» or «Καλλιέργειες» as the tab (#3); a verb for «μπλοκαρισμένες» (#5); «Εμβαδόν» or «Έκταση» (#12); the exact iOS «Add to Home Screen» label on his iPhone (#13); the «Πληροφορίες» group header (#22); block titles «Συνθήκες σήμερα» and «Μην μπείτε»; «Σκευάσματα» for the products row although it also lists fertilisers. Owner choices: dark theme yes/no (#90); half crates in the harvest counter (#75); pre-fill the start time or ask the duration (#77); Greek home-screen name «Αλώνι» while the name is provisional (#82).
