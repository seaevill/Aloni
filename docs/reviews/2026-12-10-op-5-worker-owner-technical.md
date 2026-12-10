# op-5 (A): today's worker view, measured (technical note)

Date 2026-12-10, base `origin/main` cf75ce36. Docs and measurement only; no app change. Plain-Turkish version for Bora: `docs/urun/2026-12-10-op-5-isci-ve-sahip-senaryolari.md`.

Labels: **EVIDENCE** (how it was measured / file:line), **ESTIMATE** (calculated or assumed, not verified), **UNKNOWN** (no data).

## 1. Method (EVIDENCE)

- Season Demo farm (fictional data), fixed clock `2026-11-20T10:30:00Z` (12:30 Athens), worker «Νίκος», owner flow into the worker view as in `tests/e2e/task-budgets.spec.ts` (`workerStart`): Άλλα → Ρυθμίσεις και σύνδεση → Προβολή εργάτη (Demo only) → pick worker.
- Chromium (`/opt/pw-browsers/chromium-1243`), touch context, `locale el-GR`, viewports 320/375/390/430 × 812 (+ 320×568), Greek (`el`) and Hindi (`hi`, picked with `pickWorkerLang`). WebKit is not measured here (CI only).
- «First day» = the privacy card «Τα δεδομένα σας» is open (fresh phone); «later day» = after «Κατάλαβα» (`noticeSeen`, device-local).
- Counts use pe-3's `Count` (`app/tests/e2e/helpers/tap-count.ts`): taps, typed chars, choices, scrolled px (smallest scroll that shows the target between the fixed bars), screens. A fresh context per task.
- Static facts (position, font size, target size, first-viewport content) read in `page.evaluate` at scroll 0; «usable» = 812 − the sticky worker-actions bar (88 px) = 724 px.
- ui-scan (`npm run ui-scan`, `UI_SCAN_SHOTS`) was run too: worker rows in `docs/measurement/op-5/ui-scan-worker-rows.md`; PNGs `docs/design/v2/shots/op-5-worker-{el,hi}-375.png` are its 375 px full-page captures (first-day state, fixed bars put in flow only for the capture).
- Harness: a throwaway Playwright spec (~160 lines: `Count` + `page.evaluate`, config on port 7853) that was **not committed** (PR size gate, rule 1); it only combines existing helpers (`fixClock`, `iphone`, `loadDemoAndSettle`, `openWorkerView`, `pickWorkerLang`, `Count`) and can be added as a follow-up PR on request. Raw results, one JSON per line: `docs/measurement/op-5/raw-results.jsonl` (`r-<width>-<lang>` = full run; `rerun-*` = two flows re-run after fixing the harness' own assertions, below; `locked-375-<name>-<lang>` = workers whose job sits on a locked field).
- Harness caveats (EVIDENCE): the first run's `J-note-tomorrow` and one `J-done-picker` (430 el) failed on the harness' own count assertions (Demo already holds 3 notes; job count read after the action). Fixed, re-run, numbers are in `rerun-*`. The `W1`/`W2` baselines in `tests/fixtures/tap-budgets.json` (taps 4 / 7) match here; scrolled px differ (W1 261 / W2 1221 at 375 vs 0 / 957 here) because the start state differs (we pick the worker explicitly, order of `see` calls); UNKNOWN which part exactly.
- Task time is **UNKNOWN** (automation speed says nothing about a human); ESTIMATE only, at ≈ 1.5 s per tap.

## 2. First viewport, 375×812, Νίκος (EVIDENCE; px from page top; usable 724)

| Element | el later | el first day | hi later | hi first day |
|---|---|---|---|---|
| Επανείσοδος line (`worker-rei-line`) | 233–313 yes | 233–313 yes | 343–465 yes | 343–465 yes |
| Job «what» (`worker-job-what`) | 408–458 yes | 1010–1060 **no** | 541–616 yes | 1123–1198 **no** |
| Dose (`worker-dose`) | 514–538 yes | 1115 no | 671–693 yes | 1253 no |
| «Έγινε» (`job-done`) | 594–666 yes | 1196 no | 751–823 **no** | 1334 no |
| Harvest / Observe buttons | sticky, always | same | same | same |
| Crate target | none | none | none | none |
| Page height | 2034 | 2553 | 2152 | 2653 |

Other widths (later day, el / hi, `what` top, `done` bottom vs usable 724): 320 → 492 / 564, done 798 / 847 (no / no); 390 → 408 / 518, 666 / 801; 430 → 408 / 496, 643 / 753. At 320×568 (usable 480) the job «what» (492 el, 564 hi) is below the fold in both languages; the REI line is visible in el (317–397) and in hi (344–489 ends past 480, partly cut).
First-day numbers at other widths: `what` 1161 (320), 1010 (390), 987 (430) in el; all below the fold.

Hindi shifts everything ≈ 130 px down at 375: the `hi-review` note (`WorkerApp.tsx:202`, Greek+Hindi «translation not yet reviewed»), a 3-line REI line (122 px vs 80), and 20-px lines wrapping.

Demo-only rows are part of the measurement and absent for a real worker (ESTIMATE of their height: ~100–140 px): the chooser `h2` «Εργάτης» + 3 name buttons (`:213`), the Demo ribbon (`:201`), «Έξοδος…» (`:311`).

## 3. Text and targets (EVIDENCE)

- Floors: 16 px worker, 18 px Hindi (`--worker-hi-text`, tokens.css:10; `styles.css:328`), dose line pinned 17 px (`--fs-dose`, `styles.css:147`, dt-10). Text below floor: 0 at 4 widths × 2 languages (ui-scan agrees: «0 <16px», «0 <18px»). Hindi dose 17 px < 18: the pinned exception, reported by the harness as `hiDoseBelowFloor: [17]`.
- Targets: smallest interactive element is 72 px high in every state and width (`minButtonH 72`; `--tap-big:72px`, tokens.css:18); 0 elements under 44, 56 or 72 px; ui-scan «Targets <44 px: 0». kurallar.md rule 7 and PLAN §1 set 72 px for workers, so 56 px is not the worker floor.
- Overflow: none at 320–768 (ui-scan).

## 4. Task costs, later-day state, 375 px (EVIDENCE)

| Job | taps | chars | choices | scroll px el / hi | screens |
|---|---|---|---|---|---|
| see today's job (`worker-job-what`) | 0 | 0 | 0 | 0 / 0 | 1 |
| see dose | 0 | 0 | 0 | 0 / 0 | 1 |
| reach «Έγινε» | 0 | 0 | 0 | 0 / 107 | 1 |
| Mark done, date-time picker (= pe-3 W1 path) | 4 | 0 | 1 | 0 / 115 | 1 |
| Mark done, start chip (`startchip.h1`) | 3 | 0 | 1 | 49 / 159 | 1 |
| Harvest 12 crates to store (= W2 path: chip, +10, +1, +1, dest, save) | 7 | 0 | 2 | 957 / 1142 | 2 |
| Observation (Παρατήρηση: field, kind, note, save) | 5 | 9 | 2 | 549 / 487 | 2 |
| Note for tomorrow (`note-text`, `note-add`) | 2 | 9 | 0 | 918 / 1036 | 1 |
| Reach the note box from the top | 0 | 0 | 0 | 882 / 1000 | 1 |

All widths (el / hi scroll px):

| Job | 320 | 375 | 390 | 430 |
|---|---|---|---|---|
| done, picker | 96 / 139 | 0 / 115 | 0 / 93 | 0 / 45 |
| done, chip | 132 / 182 | 49 / 159 | 49 / 136 | 25 / 89 |
| harvest | 1215 / 1302 | 957 / 1142 | 935 / 1117 | 913 / 1048 |
| observation | 465 / 508 | 549 / 487 | 549 / 509 | 549 / 486 |
| note for tomorrow | 1139 / 1130 | 918 / 1036 | 918 / 991 | 870 / 943 |

Taps, chars, choices and screens are identical across the four widths and both languages for every job.

Locked jobs (Demo workers on a field under re-entry, 375 px, later day; `locked-375-*` in the raw file): Ελένη (2 jobs) el chip 569–656 (88 px, visible), hi 701–860 (159 px, bottom 136 px below the fold); Θεόδωρος el 592–662 (69 px, visible), hi 749–867 (117 px, starts below usable 724, i.e. behind the sticky bar). «Έγινε» is at 668 / 872 / 674 / 879. Νίκος's first job is not locked (his lock row is absent).

Not measurable in the Demo (UNKNOWN): the real-farm worker (a signed-in worker has no «Δεν έγινε»: `job-skip` is `!real` only, `WorkerApp.tsx:234`).

## 5. Findings and options (each saving is an ESTIMATE; nothing built)

**Task.** First day: the open privacy card pushes the job one screen down (408 → 1010 px, EVIDENCE); Hindi adds ~130 px (EVIDENCE). The notice was moved above the jobs on purpose (dv-22, DECISIONS 2026-12-09; hata-65 keeps the REI line first).
 - A. Put the notice under the jobs on the first day too: saves ≈ 600–780 px / about one screen once per phone and worker; changes a dv-22 decision (Bora). New Greek/Hindi: none.
 - B. Hindi review note as a one-line chip: ≈ 60–100 px. None.
 - C. One-card first screen (REI line + first job + «Έγινε» only, rest below): job and button in the first viewport for both languages and at 320×568; ≈ 0–250 px. None.

**Location.** The field is the 3rd word of one sentence (`WorkerApp.tsx:226`); in Hindi it wraps to 3 lines and the Greek parcel name sits inside Hindi text; no sketch/map on the worker screen (no such test id in the page: list below). UNKNOWN: whether Hindi readers recognise the Greek name.
 - A. Field name as its own big line: 0 taps, shorter read. None.
 - B. The owner-screen parcel sketch as a 56–72 px thumbnail on the card: recognise without reading. None. (A fixed picture, not location tracking; rule 7.)
 - C. Field number or colour chosen by Bora: needs a decision, may need a new word.

**Quantity.** Only the dose line (`worker-dose`, `:228`); no area, total or crate target. The planned «Κοπή σήμερα» cards (design PLAN §4, ar-1c) are not on the worker home: test ids present are `worker-rei-line, worker-job…, worker-dose, job-done, job-skip, worker-board, worker-free-job, rec-today, notes, note-text, note-add, worker-done, worker-data, worker-actions, worker-tab-harvest, worker-tab-observe`. `HarvestForm.tsx` has no target line (grep).
 - A. Crate target on the card and in the form (ar-1c): harvest 7 → 4 taps (PLAN §6 target). A new Greek/Hindi string is likely: Bora decides.
 - B. Show the job's area (στρ.), no computed total: none beyond existing «στρ.»; a computed total is an agronomist/Bora decision (app never chooses a dose). The dose value and format never change (safety rule 1; dt-10 test pins «0,1 kg/στρ.»).

**Safety.** Good: the REI line is inside the first viewport in all 8 width×language cases (EVIDENCE, hata-65 holds, even with the notice open). Risk: Hindi lock chips show Greek and Hindi together (DECISIONS 2026-11-19) so they are 117–159 px and fall below the fold (see §4). Hindi dose 17 px under the 18 px floor (pinned). UNKNOWN: whether workers understand the red line without reading.
 - A. Lock chip as the first row of the card: the lock is always in the first viewport; saves ≈ 0–150 px of scroll on locked Hindi jobs. None.
 - B. Hindi large + Greek small in the chip: ≈ 40–60 px. None (same texts; the Hindi is unreviewed, so shortening the Greek waits for the reviewer).
 - C. A symbol-first status strip (free / wait / locked, using existing icons). None; colour meaning needs Bora.
 The safety text, REI/PHI and dose values do not change in any option.

**Completion.** Done = 4 taps with the picker, 3 with a start chip; the form has 6 controls; the harvest is 7 taps with 913–1302 px of scroll; the 10 s undo hold applies. UNKNOWN: the real error rate.
 - A. Preselect a start chip: «Έγινε» 3 → 2 taps. Open owner decision (#77 in the design plan): a wrong time enters a spray record. None.
 - B. Sticky confirm/save button: 25–180 px (done) and ≈ 300 px (harvest). None.
 - C. Fold «end time» and «note» under their existing labels: form ≈ 220 px shorter. None.
 - D. Last-used destination preselected in the harvest: 7 → 6 taps (TECH-SPEC «last-used defaults»). None.
 - E. Real-farm «Δεν έγινε»: a product/rules question (UNKNOWN whether the omission is deliberate).

## 6. Owner side (EVIDENCE, secondary)

pe-3 baselines, Chromium 375 px, `tap-budgets.json`: O2 2 taps / 2009 px / 2 screens; O4 6 / 409 / 3; O5-note 3 / 2051 / 2; O7 6 / 2344 / 4; O8 4 / 1946 / 4. Not re-measured here. Human time and error rate: UNKNOWN.

## 7. Unknowns that block a good choice

Own vs shared phone (TECH-SPEC open decision 1); worker reading level in Greek and Devanagari; Hindi review date; whether the 320×568 device class is used; glove/sun conditions; real task time and error rate (the worker round of `docs/measurement/PLAN.md` §4 supplies them).
