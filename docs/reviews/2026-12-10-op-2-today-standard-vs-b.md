# op-2 (phase A): Σήμερα standard vs `?today=b`, measured comparison (2026-12-10)

Phase A only: comparison, no conversion, no app code change. Base: main `9beeecab`. Bora, 10 Dec (`docs/DECISIONS.md` 2026-12-10, op-2): compare the standard Σήμερα with the B preview; safety, order fulfilment, late jobs and record creation first; convert B's temporary CSS hiding and separate DOM placement into a single-screen architecture only after the final design is approved. Goal sentence: the farmer opens the app and knows what to do without reading. Every number is labelled **EVIDENCE** (how it was obtained), **ESTIMATE** or **UNKNOWN**. Bora's Turkish summary: `docs/urun/2026-12-10-op-2-bugun-karsilastirma.md`.

## 1. History of B (EVIDENCE: `git log`, `docs/DECISIONS.md`, `durum.json`)

| When | What |
|---|---|
| 2 Dec | Council draft A/B/C drawn and measured (`docs/urun/2026-12-02-gece-raporu.md` §1, §10; images `docs/urun/pe-2026-12/img/`: mock-ups, not code). B coded as a preview: #934 `70ffd6e5`, merged only behind `?today=b` (DECISIONS 2026-12-02: «default Σήμερα is byte-identical»). |
| 2 Dec | pe-4 done (shared add list, «Φόρτωση σήμερα» day fix). **pe-5 «Σήμερα B varsayılan olsun mu?» is still `bora-bekliyor`** with four open questions: keep the old «Το πιο σημαντικό σήμερα» sentence; spray/harvest buttons now behind «Καταγραφή» (one tap more); `today=b` exact match (bekçi NIT); an in-app switch on the phone. |
| 2 to 5 Dec | Five follow-up commits had to mirror a safety fix of the standard screen into B: #1003 (hata-103), #1042/#1043 (hata-129/130), #1045 (hata-131), #1152 (q-2z). EVIDENCE: `git log -- app/src/ui/TodayB.tsx`. |
| 10 Dec | This comparison. Earlier: mock-ups A/B/C and B alone at 375 px (`gece-raporu` §10, y 128 to 717; today's B numbers agree with it). No measured side-by-side of the coded standard and B, no tap counts and no timing of the first frames existed. |

## 2. Method

- App: `npm run build` of main `9beeecab`, served with `vite preview`; season Demo (Άλλα → «Φόρτωση επίδειξης», `demo-season-load`), fixed clock `2026-11-20 12:30` Athens (loads board says tomorrow) and `07:00` (says today). Same clock as pe-3 and `today-b-preview.spec.ts`.
- Widths 320 / 375 / 390 / 430 px, height 812 px, touch. «First viewport» is given two ways: 812 px (as asked) and **755 px**, because the fixed tab bar starts at y 755 (EVIDENCE: `nav.tabs` top).
- **All numbers are Chromium 1243** (`PW_BROWSER=chromium`). WebKit (CI, the iPhone engine) is not installed here: WebKit numbers are **UNKNOWN**. Existing specs `today-b-preview`, `today-holds-first-frame`, `fab-keep-guard` re-run in Chromium: 58 passed (EVIDENCE, log not committed).
- Taps and scroll: the pe-3 driver `app/tests/e2e/helpers/tap-count.ts` (`Count`: taps, smallest scroll that shows the target between the fixed bars). Check of the driver: the harvest task reproduces the committed pe-3 `O4` baseline (committed 6 taps, 2 chars, 3 choices, 409 px; measured 6 / 2 / 3 / 413 px).
- Page metrics: the `ui-scan` measure (overflow, targets under 44 px, text under 14 px, axe serious/critical via `@axe-core/playwright`, page height). Positions: `getBoundingClientRect` + `checkVisibility`; an element inside a closed `<details>` counts as not drawn.
- Dynamics: a `MutationObserver` + `requestAnimationFrame` recorder installed before the reload; CDP CPU throttle 4x and slowed IndexedDB reads (the technique of `today-holds-first-frame.spec.ts`); a cold start (service worker and caches removed, cache off, 1.6 Mbit/s, 150 ms, CPU 4x); `layout-shift` entries; IDB call counter on `IDBObjectStore`/`IDBIndex`.
- The measuring scripts are throw-away (`op2-*.spec.ts`, `op2*.config.ts`) and are not in this PR (450-line gate counts docs). **Limits:** one fixture (the Demo); no real human timing, so **seconds are UNKNOWN**; no real iPhone, no VoiceOver.

## 3. Results

### 3.1 First viewport at 375 px (EVIDENCE: block map, `y` in page px, 812 line / 755 line)

| Top to bottom | Standard | B (`?today=b`) |
|---|---|---|
| App bar, Demo strip, farm line | 0 to 116 | 0 to 116 |
| Safety | weather card 128 to 472 first; then REI line 263 to 330, **one** named unknown wait («Δείτε γιατί», 338 to 394), Μητρώο line 402 to 463 | REI line 128 to 196, **both** unknown waits 206 to 327 (three at most, then «+N») |
| Record start | «Νέος ψεκασμός» / «Καταγραφή συγκομιδής» 484 to 556 | «Φόρτωση σήμερα» / «Καταγραφή» 589 to 645 |
| Orders | line «Για αύριο παραγγέλθηκαν: …» at **1043 to 1099** (231 px under 812) | row «5 είδη με παραγγελία για αύριο / Δεν κόβονται: Αντίδια, Ρόκα» 338 to 426 |
| Late jobs | «Καθυστερημένες 2» at **1193** to 1364 (381 px under 812) | row «2 δουλειές καθυστερούν» 426 to 492 |
| Hold / unknown count | «7 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» at **943 to 999** (131 px under 812) | row «4 χωρίς αναμονή / 5 σε αναμονή · πρώτη λήγει Σάβ 21 Νοε, 09:00» 492 to 580 |
| Free to cut | «4 φυτεύσεις» header 570 + four rows to about 940 | same block, moved down to 782 (rows from 842) |
| Weather | 4 tiles + 5 day chips, 128 to 472 | one line 649 to 717 |
| Page height | **1984 px** (morning 1995) | **2122 px** (morning 2166), +138 px (+7 %) |

PNGs: `docs/design/v2/shots/op-2-standard-375.png`, `op-2-b-375.png`, `op-2-standard-430.png`, `op-2-b-430.png` (full page, a red dashed line marks y 812; the tab bar and the «+» are drawn in flow for the capture, as `ui-scan` does). 320 and 390 px images are not committed (session files `op-2-{standard,b}-{320,390}.png`).

### 3.2 Safety (EVIDENCE unless marked)

| Question | Standard | B |
|---|---|---|
| REI line inside 812 / 755 px, 320 to 430 | yes, y 263 (320: 263 to 349) | yes, y 128 to 196 |
| Every «άγνωστη αναμονή» row named in the first viewport | **no**: one is named (urgent line); the unknown rows sit inside a **closed** fold under the «7 φυτεύσεις …» row (y 943), 1 tap + scroll (T6b below) | **yes**: 2 of 2 at y 206 to 323-327 at every width; a 4th and more fold into «+N» (cap `MAX_UNKNOWN = 3`, `TodayB.tsx:41`) |
| Hold count inside 812 px | no, 131 px under at 375 (437 px at 320: 1249 to 1305) | yes, y 492 to 580 (320: 580 to 712) |
| Blocked / unsigned label states | drawn as unknown waits from the same `cutToday` lines; other label states not probed separately (UNKNOWN) | same rows, drawn earlier |
| `data-fab-keep` marks (hata-103) | on the old lines | on the B lines; the old lines keep theirs while hidden |
| Do both wait for the same reads? | **No, not the same, and B is later.** Standard: `loaded` (5 tables) and `holdsRead` (`label_uses`, `job_plantings`, `job_spray`, `Today.tsx:190-191`). B: first the standard's `.cond` must exist (`place()`, `TodayB.tsx:143-146`), then 11 own reads settle (`:64`, `:96`) | |
| First-frame behaviour (4 scenarios, 375 px) | a cut count is never on screen without the REI line (0 frames in 4 runs) | **1 frame in each of 4 runs shows «4 φυτεύσεις» without the named REI line and without the named unknown rows** (the standard hold fold «7 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή», badge blocked, IS visible in that frame): 3 ms (normal), 265 ms (CPU 4x), 217 ms (CPU 4x + slow reads), 203 ms (slow reads only) |

Why the gap exists (EVIDENCE: `TodayB.tsx:61`, `:96`, `today-b.css:28`): `html[data-b]` is switched on when `TodayB` **mounts**, but `TodayB` draws nothing until its 11 reads are in. In between, the standard REI/urgent lines are hidden by CSS and B has not drawn its own, while the standard cut block (not hidden) already states a count and its hold fold «7 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» is drawn. What is missing in the gap frame is exactly the named REI line and the named unknown rows, not every hold signal. `today-holds-first-frame.spec.ts` does not catch it: its B check watches only `b-nowait`/`b-jobs` numbers (`:11`). ESTIMATE: low harm (the cut rows carry their own state chips; the count excludes held rows; no PHI is released), but it is the exact condition q-2z removed from the standard screen. UNKNOWN: duration on a real phone (CPU 4x gave about 0.2 s).

### 3.3 Order fulfilment

| Check | Result |
|---|---|
| Is «what must be cut / loaded today» first? | **Neither shows crates on the first screen.** B shows how many crop types are ordered and which cannot be cut (338 to 426); the standard shows names with counts («Άνηθος 1½ · Αντίδια 2 · και 3 ακόμα») but at y 1043. Crates per crop need one tap in both (T7). Crates against supply is the op-3 formula, still waiting for Bora. |
| Numbers equal? (Demo, EVIDENCE) | free 4 = 4; late 2 = 2; ordered crop types 5 = «2 named + και 3 ακόμα»; held 5 + unknown 2 = standard's 7. Same functions: `cutToday`, `reiToday`, `jobHub`, `useLoads` (`TodayB.tsx:66-71` vs `Today.tsx:179,210-211`). **Not the same code:** the free/held filters (`TodayB.tsx:77-78` vs `Today.tsx:127-128`) and the orders summary (`TodayB.tsx:82-91`) are copies. |
| **Defect F1 (EVIDENCE, reproduced)** | Farm with one parcel, orders only for products with no crop link (the `hata-147` fixture). Standard line: «Δεν μετριέται: 2 είδη χωρίς αντιστοίχιση.» (`data-state="unmapped"`). **B row: «0 είδη με παραγγελία για αύριο».** B never reads `loads.unmapped` (`TodayB.tsx:87` vs `LoadsBoard.tsx:107-108`). Mixed case (1 mapped, 1 unmapped): B says «1 είδη με παραγγελία για αύριο / Σπανάκι», the standard adds «1 προϊόντα χωρίς αντιστοίχιση …». This breaks the op-3 rule «unknown is never zero». |
| 07:00 | B says «για σήμερα» and adds «Φορτώσεις σήμερα που δεν έχουν σημειωθεί: N» (unmarked loads); the standard line does not (`LoadsBoard.tsx:151` only in the board). |

### 3.4 Late jobs, record creation, frequent jobs (EVIDENCE; cell = taps / scrolled px; 0 = already on screen)

| Task (start unless stated) | 320 std | 320 B | 375 std | 375 B | 390 std | 390 B | 430 std | 430 B |
|---|---|---|---|---|---|---|---|---|
| Spray: open form (T2) | 1 / 0 | 2 / 30 | 1 / 0 | 2 / 0 | 1 / 0 | 2 / 0 | 1 / 0 | 2 / 0 |
| Harvest: open form (T1) | 1 / 0 | 2 / 30 | 1 / 0 | 2 / 0 | 1 / 0 | 2 / 0 | 1 / 0 | 2 / 0 |
| Harvest: full record, 12 crates (T1f, pe-3 O4) | - | - | 6 / 413 | 7 / 413 | - | - | - | - |
| Job: open «+ Ανάθεση» form (T3) | 1 / 743 | 2 / 30 | 1 / 426 | 2 / 0 | 1 / 426 | 2 / 0 | 1 / 418 | 2 / 0 |
| Note: open observation form (T4) | 2 / 0 | 2 / 30 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 | 2 / 0 |
| **Late job: open the first one (T5)** | 1 / 881 | 2 / 0 | 1 / 541 | 2 / 0 | 1 / 541 | 2 / 0 | 1 / 534 | 2 / 0 |
| Late job via the card lower down (T5b; both have it) | 1 / 881 | 1 / 1030 | 1 / 541 | 1 / 680 | 1 / 541 | 1 / 676 | 1 / 534 | 1 / 646 |
| Why is the first unknown wait unknown (T6) | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 |
| Why is the **second** unknown wait unknown (T6b) | 2 / 1288 | 1 / 0 | 2 / 619 | 1 / 0 | 2 / 614 | 1 / 0 | 2 / 591 | 1 / 0 |
| Loads: open what leaves (T7) | 1 / 669 | 1 / 30 | 1 / 352 | 1 / 0 | 1 / 352 | 1 / 0 | 1 / 344 | 1 / 0 |
| Weather sheet (T8) | 1 / 0 | 1 / 102 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 | 1 / 0 |
| Harvest from a free row, «Κοπή» (T9) | 1 / 118 | 1 / 351 | 1 / 0 | 1 / 156 | 1 / 0 | 1 / 152 | 1 / 0 | 1 / 130 |

Reading: B costs **one tap more** for every record start (the list behind «Καταγραφή», `QuickAdd.tsx:68`, shared with the old «+»), and at 320 px its button ends 22 px under the tab bar (777 vs 755), hence 30 px of scroll. B saves scroll, not taps, for loads, late jobs and assigning a job (0 px instead of 352 to 881 px; the standard «+ Ανάθεση» (`job-open`) is still drawn in B at y 1255, 1 tap plus scroll), and saves both for the second unknown wait, because they are on the first screen. B moves the free rows down (T9 needs 130 to 351 px). Same five forms open in both: `SprayForm`, `HarvestForm`, `JobForm`, `ObservationForm` are the same components; only the way in differs (`TodayB.tsx:74`, `:125`). Seconds: **UNKNOWN**. The sheets and forms behind the first tap are identical, so only the first step is compared.

### 3.5 Page metrics (EVIDENCE, `ui-scan` measures)

| Width | Height std / B | Overflow | Targets under 44 px | Text under 14 px | axe serious+critical |
|---|---|---|---|---|---|
| 320 | 2369 / 2517 (+148) | none | 0 / 0 | 0 / 0 | 0 / 0 |
| 375 | 1984 / 2122 (+138) | none | 0 / 0 | 0 / 0 | 0 / 0 |
| 390 | 1984 / 2118 (+134) | none | 0 / 0 | 0 / 0 | 0 / 0 |
| 430 | 1955 / 2067 (+112) | none | 0 / 0 | 0 / 0 | 0 / 0 |

The v2 plan target for Σήμερα is 1800 px (`docs/design/v2/PLAN.md` §6): standard is 184 px over at 375, B 322 px over. A raise of the height budget needs a DECISIONS line (`screen-heights.json`, committed `today.height` 2079 for its own fixture, not comparable to the 1984 here).

### 3.6 Dynamics, duplication, size (EVIDENCE: Chromium; phone effect ESTIMATE)

| Item | Standard | B |
|---|---|---|
| IndexedDB calls within 2.5 s of a reload | 55 | 72 (+17, +31 %): all 11 Σήμερα tables, weather and the loads data are read a second time (`TodayB.tsx:62-63`, `:73`) |
| Nodes under `section.today` | 355 | 421 (+66, +19 %) |
| Mounted but hidden `data-testid` nodes | 21 (folded cut rows) | 58: 37 more, among them `rei-line`, `urgent`, `spray-open`, `harvest-open`, `loads-line`, `quick-open`, the weather tiles, a second `today-register` |
| Layout shift on a cold load (CLS; my run plus the bekçi's three runs, so the spread is run-to-run noise; only the qualitative claim is firm) | range over runs: fast 0 to 0.40, slow 0.44 to 0.70 | range over runs: fast 0.02 to 0.63, slow 0.68 to 1.66 |
| Cold slow load, what is on screen | one layout | the **standard layout (REI line included) for 318 ms, then it is hidden, 87 ms with no REI line anywhere, then B's** (t 4210, 4528, 4615 ms). Cause: B lives in the lazy `TodaySheets` chunk (`TodaySheets.tsx:117`), fetched after the first screen (`main.tsx:37`) |
| Size | – | lazy chunk +7.3 kB JS and +3.3 kB CSS raw; whole build +12.3 kB raw / +4.2 kB gzip (scratch build without `import './TodayB'`). Not in the first-load JS, but in every user's precache (EVIDENCE: build output) |
| Tab order against screen order (first 16 shown, inversions over the whole page) | 1 inversion | 0 (host is inserted before `.cond`, `TodayB.tsx:145`) |
| Code and tests carried for B | – | 227 lines of code and strings (151 + 28 + 3 x 16) and a 188-line spec of its own; B also appears in `fab-keep-guard` (142 lines), `today-holds-first-frame` (113) and `rei-cut-read-failed` (96), which are shared with the standard |

### 3.7 Cost and risk of the CSS-hiding / separate-DOM approach

| Item | Class | Evidence |
|---|---|---|
| Hidden blocks stay mounted and keep reading (+17 reads, +66 nodes, 37 extra hidden test-id nodes) | EVIDENCE | §3.6 |
| Two sources of the same number on one screen, worded differently («4 χωρίς αναμονή» and «4 φυτεύσεις»; «2 δουλειές καθυστερούν» and «Καθυστερημένες 2»; «5 σε αναμονή» and «7 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή»), plus a second copy of the logic (F1) | EVIDENCE | §3.1, §3.3 |
| Each safety fix has to be done twice (5 follow-up commits in 3 days) | EVIDENCE | §1 |
| The hiding switches on when B mounts, not when it draws (safety gap) | EVIDENCE | §3.2 |
| A late chunk makes the standard layout flash and then jump | EVIDENCE (Chromium); ESTIMATE for a phone | §3.6 |
| Tests use the hidden old block as their oracle («B shows exactly as many REI lines as the old layout», `today-b-preview.spec.ts:158-160`): deleting the old block removes the check | EVIDENCE | spec |
| `MutationObserver` on `document.body` runs `place()` on every DOM change; `html[data-b]` is never cleared (the parked tree never unmounts) | EVIDENCE (code, `TodayB.tsx:148`); cost **UNKNOWN** | |
| Screen reader: `display:none` copies are not read (axe 0 serious/critical in both) | EVIDENCE for axe; **UNKNOWN** for real VoiceOver/TalkBack | |
| `location.search.includes('today=b')` also matches `?today=bad` (bekçi NIT, pe-5); no in-app switch, so the installed phone app cannot open B at all | EVIDENCE (`TodayB.tsx:151`, grep) | |
| Preact diffing against a node it did not create (the host) | UNKNOWN: no failure seen in 58 passing specs; not stress-tested | |

## 4. Findings by class

**EVIDENCE:** F1 orders zero vs «not counted» (§3.3); F2 first-frame safety gap (§3.2); F3 cold-load flash and CLS (§3.6); B puts REI, unknown waits, orders, late jobs and the hold count inside 755 px at 320 to 430 px; at 375 px the standard leaves the hold count, orders and late jobs 131, 231 and 381 px under 812 (§3.1); B costs one tap on every record start and +112 to +148 px of page; both pass axe, overflow, 44 px and 14 px checks; the logic is partly duplicated.
**ESTIMATE:** F2 harm is low; F3 on a 4G phone looks like the slow-run frames; the first-screen order saves the scroll of 131 to 381 px per look at the 5 a.m. questions (may anyone enter, what is ordered, what is late); the time this saves is UNKNOWN.
**UNKNOWN:** seconds per task (needs the pe-3/OLCUM stopwatch session); WebKit and real iPhone numbers; VoiceOver order; whether workers on B-like screens read faster; whether the farmer wants crates, not crop types, on the first line (op-3).

## 5. Recommendation (Bora decides)

1. **Take B's first-screen order** (safety, unknown waits, orders, late jobs, hold ledger) as the target: it is the only one of the two that answers the morning questions without scrolling. **Do not take B's mechanism**, and do not make `?today=b` the default as it is: F1 and F2 would ship, and every later safety change would again be done twice.
2. **Keep «Νέος ψεκασμός» / «Καταγραφή συγκομιδής» one tap away** (a hybrid: B's ledger plus the standard's pair). B's «Καταγραφή» list costs a tap on the most frequent writes and clips at 320 px. This changes B's look, so a comparative preview at 320/375/390/430 comes before any build (not made here: docs only).
3. Weather: one line on the first screen is enough; the sheet holds the 5 days and humidity (`WeatherSheet.tsx:48`, `:51`).
4. F1 and F2 are real bugs of B; fix them inside the conversion, not as patches on the CSS approach. If Bora picks the standard, B is simply deleted: 415 B-only lines (`TodayB.tsx`, `today-b.css`, `tb.*.json`, `today-b-preview.spec.ts`) plus the B parts of three shared specs.

Decisions for Bora: (a) standard / B / hybrid; (b) one-tap record buttons kept (+1 tap vs B)?; (c) keep the old urgent sentence «Το πιο σημαντικό σήμερα» (B hides it; its unknown-wait part is covered by B's rows, the «most urgent» ordering is not); (d) weather line or strip at the top; (e) the first orders line: crop types (B now) or crates per crop (needs op-3 approval); (f) in-app switch for B on the phone (pe-5); (g) approve the comparative preview of the hybrid.

## 6. Single-screen conversion after Bora's choice (outline, no code; ESTIMATE of size)

Rule 8 of the plan stays: every visible slice is a preview first. The new parts are built behind `?today=b` until the last slice, so the default screen does not change before Bora says so.

| # | Slice | Size | Test first |
|---|---|---|---|
| 0 | (only if B or hybrid) fix F1: orders row says «not counted» from `loads.unmapped` | about 60 lines | red test with the `hata-147` fixture on `?today=b` |
| 1 | One data hook `useTodayData()` (11 tables, weather, loads, rei, cut, late, one settled gate) used by Today and B; removes the 17 extra reads; no visual change | about 250 | IDB call counter test; all today specs |
| 2 | Safety block as one real component (REI, unknown rows with the `+N` cap, hold ledger) under one gate; the gap of F2 is closed | about 300 | frame test: no frame with a cut count and no REI/unknown line (today red for B) |
| 3 | Orders / late / hold ledger rows as the real header of Σήμερα; duplicates below removed per Bora's choice | about 350 | numbers equal on one screen; height budget |
| 4 | Action buttons and weather line as real nodes; delete `.cond`/`.pair` hiding, `place()`, `MutationObserver`, `today-b.css`, `data-b` | about 300 | focus return, 44 px, 320 to 430 first-screen spec |
| 5 | Tests: one layout in `today-b-preview`, `fab-keep-guard`, `today-holds-first-frame`; height and tap budgets re-based with a DECISIONS line | about 300, mostly deletions | |
| 6 | Make it the default, remove `?today=b` and `tb.*.json` (same wording, no new Greek), previews at 4 widths before/after | about 150 | |

About six PRs, 1500 changed lines of which roughly a third are deletions (ESTIMATE); order 0, 1, 2, 3, 4, 5, 6, each under the 450-line gate.

## 7. File map

`app/src/ui/TodayB.tsx` (61 data-b, 64 settled, 77-91 copies, 96 null, 99-131 blocks, 138-151 host and switch), `app/src/ui/today-b.css:28` (hiding rule), `app/src/ui/Today.tsx` (190-191 gates, 237 `.cond`, 257 `.pair`, 262 cut block, 295 `QuickAdd`), `app/src/ui/QuickAdd.tsx:68` (`quickAddOpen`), `app/src/ui/LoadsBoard.tsx:104-111` (loads line, unmapped), `app/src/ui/TodaySheets.tsx:117` (B's import), `app/tests/e2e/today-b-preview.spec.ts`, `today-holds-first-frame.spec.ts`.
