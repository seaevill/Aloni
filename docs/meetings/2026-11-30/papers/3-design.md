# Team meeting: UX/UI designer (2026-11-30)

Measured on main 7db392a, `vite preview` :4403, Chromium 1243, 375×812 (and 320), DPR 2, `el-GR`, clock 2026-11-20 10:30Z (as in `screen-heights.spec.ts`), full-season Demo. Shots: `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/meeting/shots/` (below just `shots/`). Scripts: `../designscript/`. Glare = CSS `grayscale(1) contrast(.45) brightness(1.35)`, a rough stand-in for full sun on a phone. It is not a field test. Chromium only: no WebKit in this environment.

## 0. What main looks like today (numbers)
| Screen | Height | Interactive (first viewport) | Notes |
|---|---|---|---|
| Σήμερα 375 / 320 | 4,276 / 4,532 px (4,769 once «6 φυτεύσεις ελεύθερες (πατήστε)» is opened) | 39 (13) | first viewport has **0 free cut rows and 0 jobs**; 33 shadows, 19 text runs > 700 weight, Commissioner + Arial fallback |
| Σπανάκι / Πευκάκια | 4,079 / 4,876 | 15 / 23 | parcel has 3 crop labels at 13.3 px (below the 14 px floor) |
| Αποθήκη | 7,491 | 80 (12) | 68 shadows |
| Αρχείο ψεκασμών | 5,739 | 19 (5) | |
| Spray form / harvest form | 2,792 / 1,949 | 58 / 30 | |
| Ρυθμίσεις | 3,868 | | the rules list alone is 918 px (16 rows) |
| Worker Νίκος | 3,282 | 17 (6) | |
Good news: nothing under 44 px or 56 px on any screen (ev-12 and the tap tokens work).

## 1. Where the plan is too timid or wrong
1. **The height budget is the wrong target on its own.** ≤ 1,800 px is still 2.2 screens. The plan measures only height and section tops, not what the first screen answers. Today the first 812 px hold a hero about an *unknown* wait, a KPI pair, a spark line with a stray dot and the button pair. They hold no free cut and no job (`shots/w375-01b-simera-viewport.png`). Add a **first-screen contract** to dv-1: inside 812 px there must be (a) every do-not-enter or do-not-cut line, (b) the first free cut row, (c) the first overdue or today job, or one line «N δουλειές ›». The test asserts these test-ids sit above 812.
2. **The order of the cut block is inverted today, and the plan leaves it for slice 8.** Blocked plantings are open cards (854–1,489 px, 635 px). The six free ones, the only rows you can act on, are folded behind «(πατήστε)». That breaks PLAN §5 («free rows first and open») and is the farmer's main complaint. Treat it as a defect and pull this piece of dv-8 forward (`shots/w375-01-simera-full.png`, `shots/20-cut-block-normal.png`).
3. **Glare collapses four meanings into one grey block.** Under glare the brand header, the «Το πιο σημαντικό» hero, the red Επανείσοδος bar and the two dark buttons all reach the same mid-grey (`shots/23-simera-top-sun-gray.png`). The v2 tokens keep this: blocked `#7A1A0C` and brand `#1E5236` both have a relative luminance near 0.05. A 7:1 text ratio holds *inside* each block, but the blocks look the same to each other. The plan's «no tint-only states» needs a **luminance rule between roles** (see §4).
4. **«Φως ημέρας» changes almost nothing.** It is three taps deep (Άλλα → Ρυθμίσεις → toggle) and changes only the page background, text and shadows. Green, lime and red fills stay, and the screen grows 493 px (`shots/31-simera-sunmode.png`). Its note promises «μαύρο σε λευκό», which is not true for any status. PLAN §2 #7 calls it «the outdoor answer». It is not one yet.
5. **One icon has several meanings, now.** The lock marks the «most important» pill (an *unknown* wait), PHI/REI holds and locked chips in the harvest form. Elsewhere the same unknown wait gets a clock («Λείπει αναμονή»). The red blocked fill is also used for crate shortages «Λείπουν 14» and for «Λείπει» in Σύνδεση λογαριασμού. dt-6 is slice 22. Raise it, because it is a safety signal.
6. **The plan keeps Φυτά and Χωράφια as two tabs.** Both show the same plantings sorted by two different keys. Meanwhile records, the main reason farmers use such apps (research2 C4: documentation duty; Μητρώο from 2027-01-01), stay buried in Άλλα. See the IA in §2.
7. **The worker plan stops at ordering.** The only verified evidence we have (Medhi 2011: flat navigation, graphical cues, numbers-only input, no scrolling menus) argues for a one-job-at-a-time card. Today the first job's title is a hyphenated Latin product name, «Bacillus thuringiensis υποεί-δος kurstaki WG», while the task (what, where) is small grey text. A Demo worker picker also sits inside the worker view (`shots/13b-worker-viewport.png`).
8. **Forms are left to dt-5 and dv-15 with the harvest form first.** The spray form is the legal record and the worst form: 58 controls, 14 planting tiles not grouped by field (the harvest form groups them), dose entered *before* its unit (step 4), the tab bar showing over the form and a sticky button covering tiles (`shots/09-spray-form.png`). Migrate the spray form first.

## 2. Information-architecture end state (proposal, «Bora kararı»)
- **Tabs (5):** Σήμερα · Χωράφια (segmented «ανά χωράφι | ανά καλλιέργεια», one list model, a crop row opens the crop page) · Παραγγελίες · **Αρχείο** (Ψεκασμοί/Μητρώο with the «N προς συμπλήρωση» chip, Συγκομιδές, Αποθήκη, Ταμείο) · Άλλα (Εργάτες, Πελάτες → moves to Παραγγελίες, Φωτογραφίες, Αναφορά, Πληροφορίες, Ρυθμίσεις). Old hashes keep working.
- **One way to create:** one «+» opens a sheet with the 4 form titles (Ψεκασμός, Συγκομιδή, Δουλειά, Παρατήρηση). Row actions such as «Κοπή» (dv-24) prefill. The duplicate button pair plus FAB was kept by Bora on 2026-11-28 (is-6b-4 c). Re-ask him with the numbers: the pair costs 104 px, and the FAB overlaps the register line (hata-4).
- **One page skeleton for every object** (crop, parcel, product, customer, worker): app bar → status sentence (the answer, e.g. «Για κοπή: 1 από 2 · επόμενη 13 Δεκ») → the object's main list → history (10, then «Όλο ›») → detail rows → admin (edit, archive, trail). Each fact lives on one page: weather on the parcel page and the weather sheet, not on the crop page (the crop page has a 14-day grid with 6 «—» days, `shots/03-crop-spanaki.png`).
- **Worker:** one screen. «Τώρα» card on top (job-type icon + verb + crop + field, dose large, «Έγινε» 72 px) → the rest of today as a list → two fixed buttons. No picker, no tabs, no notice above the jobs after «Κατάλαβα».

## 3. Ten simplifications (measured)
| # | Problem → smallest change | Measure now → after | Evidence | Id | Class |
|---|---|---|---|---|---|
| 1 | Free cuts folded, blocked open → free open first; blocked = 1 count row | first free row: hidden (1 tap, ≥ 1,553 px) → visible ≤ 812 px; −635 px | `w375-01-simera-full.png` | dv-8 (pull forward) | hata |
| 2 | Hero «Το πιο σημαντικό» for an unknown wait (lime primary «Δείτε γιατί») → one line in Συνθήκες | −162 px, −1 primary button | `w375-01b-simera-viewport.png` | dv-7 | tasarım |
| 3 | Bottom repeats: tomorrow board 767 px, KPIs 245 px, spark tile, «Φυτεύσεις: 12», splash 96 px | −1,100 px or more, 0 facts lost (moved) | `w375-01-simera-full.png` | dv-6, dv-10, ev-20 | tasarım |
| 4 | Splash logo at the bottom of **every** screen, open for 3 days → remove after first paint | −96 px on every screen; 1-line fix | every full shot | ev-20 / dt-1 (do now) | hata |
| 5 | Ρυθμίσεις: 16 rules each repeat «Χωρίς έγκριση γεωπόνου…», and name and sentence run together («Παράθυρο ψεκασμούΧωρίς…», `Notifications.tsx:63`, no separator) → one header sentence + 16 names | rules 918 → ~400 px | `30-settings.png` | new (hata-5) | hata |
| 6 | Φως ημέρας 3 taps deep → sun icon in the Σήμερα app bar (1 tap, stays per phone) | 3 taps + scroll → 1 tap | `30-settings.png` | new (dv-29) | Bora kararı |
| 7 | Spray form: tiles grouped by field (as in harvest), unit inside the dose field, no tab bar on forms | 58 → ~44 controls; −1 section (step 4); 2,792 → ~2,200 px | `09-spray-form.png` | dv-15 (re-order: spray form first), dt-5 | tasarım |
| 8 | Worker: picker and data notice above the jobs → picker into Ρυθμίσεις (Demo), notice becomes a bottom row after «Κατάλαβα» | first own job 1,238 → ≤ 450 px | `13b-worker-viewport.png` | dv-22, ev-26 | tasarım |
| 9 | Crop page: weather grid, two planting lists, pace card → one Φυτεύσεις list; weather only on parcel/sheet | 4,079 → ≤ 2,000 px (the weather grid alone ~800 px) | `03-crop-spanaki.png` | dv-18 (add «weather out») | tasarım |
| 10 | Άλλα 10 rows + language block → 7 rows; language and Προβολή εργάτη go to Ρυθμίσεις, Πελάτες to Παραγγελίες; the first-run card asks the language (EL/TR/EN/हिन्दी) first | 1,417 → ~950 px; a worker's language: 2 taps + scroll → 1 tap on first run | `06-alla.png`, `w375-00-first-run.png` | dv-11, dv-12; new (dt-12) | tasarım / özellik |

Smaller defects found on the way (all «hata»):
- The «Έτοιμο και χωρίς σήμα» toast sits over the Demo strip, which must always be visible (`w375-01b`).
- In the harvest form the locked chip «Ρόκα άγνωστο» is clipped.
- «Όλες οι άλλες φυτείες» uses the forbidden term φυτεία.
- The wait ring shows «14» with no unit, and its arc disappears under glare (`22-cut-block-sun-gray.png`).
- Πελάτες/Εργάτες share an icon, as do Αρχείο/Αναφορά.
- Date inputs showed `mm/dd/yyyy` and «PM» (a Chromium locale effect: check on Bora's iPhone; never rely on the native widget for the Greek read-out).

## 4. Outdoor mode details (no tint-only states, contrast for sun)
1. **Role luminance bands.** Content fills fall in three bands: light (L > 0.6: bg, surface, tints), mid (none allowed) and dark (L < 0.08). **Only «blocked / do not enter» may be a dark fill in content.** The primary action becomes ink outline on white (or lime + ink). The brand green stays in the app bar and the selected tab only. Test: every dark-fill element in `main` has `data-status="blocked"`.
2. **Every state has 3 cues: icon + word + shape.** Colour comes on top as a 4th. Blocked = filled bar + lock + a leading verb («Όχι κοπή έως…», «Όχι είσοδος έως…»). Hold/warn = 2 px solid border + clock. Unknown = 2 px **dashed** border + «?» + the word «άγνωστο». Free = sickle + «ελεύθερο». The glare screenshot must still tell all four apart.
3. **Progress rings** carry a number + unit («14 ημ.»). The arc stroke is ≥ 4 px, and the track is never the only cue.
4. **Sun mode = outline mode.** Every status fill turns white with a 3 px ink border plus its icon. Lime and brand green fills are removed. Text is ink only. Weight ≥ 600 for numbers. No faint ink-2 below 16 px. One tap from the app bar.
5. **Tab bar:** the selected tab gets a filled ink pill + bold label. The pale lime pill alone fades under glare (`23-…gray.png`).
6. **Glare check in CI:** the glare filter on 4 screens plus a pixel test that each status chip's bounding box differs from its neighbours in at least one non-colour way (border style, icon presence). The cheap version is a DOM test: each `[data-status]` contains an icon element and a text label.
7. **Numbers:** tabular, ≥ 17 px in rows, unit joined with NBSP. No «—»: «άγνωστο» instead (the crop weather grid breaks this).

## 5. Consistency rules for agents (put in `kurallar.md` after Bora agrees; each is testable)
- R1: Use only components from `ds/` (card, list row, chip, button, sheet, app bar, stat tile, empty state). A new visual pattern needs a design-plan item first.
- R2: At most one primary button per view, and no primary for «see/explain» actions.
- R3: A status is rendered through `<Status kind>`, which brings icon + word + shape. A raw red or amber background outside it fails a test.
- R4: The icon→meaning map is in one file. The lock appears only with `kind="blocked"`.
- R5: Each fact has one home page. Other places show at most one line with «›» to it. A duplicate count on the same screen fails.
- R6: An object page follows the skeleton in §2, in that order.
- R7: The first-screen contract (§1.1) for Σήμερα and the worker screen. A height budget only goes down.
- R8: Greek strings come from the glossary, in polite plural. No `text-transform`, no glyph characters in strings. Label and value are separate elements (catches `Notifications.tsx:63`).
- R9: Forms: hide the tab bar; group choices by field; put the unit inside the field; time comes from chips first; the sticky action never covers content (overlap test).
- R10: Every visible change ships before/after PNGs at 375 + 320, plus a glare version.

## 6. Design QA checklist for the bekçi (run per visual PR)
1. Height budget green; first-screen contract green (Σήμερα, worker).
2. Before/after at 375 and 320, plus glare: are the statuses still distinct without colour?
3. Count primary buttons per view (≤ 1).
4. No text < 14 px (the 13.3 px parcel labels fail today); no weight > 700; no uppercase transform.
5. Every `[data-status]` has an icon and a word; the lock appears only on blocked.
6. No «—», «0» or blank for unknown: it says «άγνωστο».
7. Targets: ≥ 56 px (owner) and ≥ 72 px (worker). FAB and sticky bars overlap nothing (320/375/390).
8. Taps for the item's flow are counted and written in the PR (before → after).
9. Glossary terms only (grep φυτει), polite plural, el/tr/en/(hi) in sync.
10. Nothing deleted: every moved item has a reachability e2e test from its new home.
11. Demo strip visible on every screen and not covered by toasts.
12. The Greek read-out of dates and numbers is not left to native widgets (decimal comma, «Δευ 23 Νοε», 24-hour time).
13. Shadows: none in sun mode; ≤ 1 elevation level per screen.
14. Hyphenation: no word broken in names, buttons, chips or titles (see «Κο-ντά», «υποεί-δος»).
15. Worker screen: no customer names or prices, no tab bar, no picker.

## 7. Questions for Bora (add to dt-11)
- Is the brand green allowed as a button colour, or does only «όχι κοπή/όχι είσοδος» stay dark (§4.1)?
- Should the sun icon go on Σήμερα (§3 #6)?
- Should the tab bar be Χωράφια+toggle and Αρχείο instead of Φυτά (§2)?
- May the team re-ask him about one «+» sheet instead of the button pair plus FAB?
