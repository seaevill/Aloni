# op-9 (A): 120-second guided Demo tour, technical annex

Date: 2026-12-10. Team: aloni-gelistirme. Base: `origin/main` at c26c4a9a. Docs only: no app code, no string added to the app. Plain-Turkish version for Bora, with the storyboard, the Greek caption drafts and his decisions: `docs/urun/2026-12-10-op-9-demo-turu.md`.

Bora (10 Dec, chat): «Ticari demo için en fazla 120 saniyelik isteğe bağlı rehberli çiftlik senaryosu hazırla.» and «ALONI'nin amacı daha fazla yazılım üretmek değil, çiftliğin daha az emekle daha güvenli ve daha kârlı çalışmasını sağlamaktır.» Main goal: the farmer understands what to do without reading. The sağ kol's reading (NOT Bora's words, not yet confirmed): only in the Demo farm, the user starts and closes it, no tracking. This document builds on that reading; nothing here is a decision.

Labels: **KANIT** = measured or shown (command, file:line); **TAHMİN** = reasoned, not measured; **BİLİNMEYEN** = not knowable from the repo. All measurements: the season Demo («Επίδειξη: πλήρης σεζόν (90 ημέρες)»), fixed clock 2026-11-20 10:30Z (12:30 Athens, the clock `tests/helpers/clock.ts` and the op-6 helpers use), Chromium 375×812 against my own `vite preview` build on private port 15873 (stopped afterwards). Not WebKit, not an iPhone. Throw-away capture scripts lived in the session scratchpad and are not committed.

## 1. Storyboard with anchors (what the tour would drive)

| # | Screen (how the tour gets there) | Anchor (existing `data-testid`, file:line) | Measured at 375 px (page y, height) | s | Cumulative |
|---|---|---|---|---|---|
| 1 | Σήμερα (tab `today`) | `rei-today` (`Today.tsx:241`) | y 263, h 67 | 12 | 12 |
| 2 | Σήμερα, same frame | `urgent` (`Today.tsx:246`) | y 338, h 56 | 12 | 24 |
| 3 | Σήμερα, scrolled so `cut-head` is at y ≈ 70 | `cut-head` (`Today.tsx:133`) + first two `cut` rows | head y 566, h 56 (`num-cut`); rows h 66–73 | 14 | 38 |
| 4 | Παραγγελίες (tab `orders`) | `loads-days` (`LoadsBoard.tsx:144`) + `loads-nocut` (`:150`) | y 135, h 56; y 207, h 22 | 14 | 52 |
| 5 | Worker view, Greek (Άλλα → `open-settings` → `open-worker-view`, `MoreSettings.tsx:63`) | first `worker-job` (`WorkerApp.tsx:225`), with `job-done` / `job-skip` | y 996, h 286 with the first-day data card open; buttons 72 px | 16 | 68 |
| 6 | Same card, Hindi (in-memory language only) | first `worker-job` | same | 12 | 80 |
| 7 | Άλλα → `open-register` (Αρχείο ψεκασμών) | `register-draft` (`Register.tsx:81`) + `register-cause` (`RegisterFillByCause.tsx:35`) | y 184, h 94; y 284, h 160 | 14 | 94 |
| 8 | Σήμερα again (message only: screens open without signal; no claim about queued records) | `nav.tabs` | fixed bar | 8 | **102** |

Sum 102 s; the start card («Ξεκινάμε») waits for a tap and is not counted; the cap is enforced by a unit test (sum ≤ 120 000 ms). Each step's seconds include its own navigation (≤ 1.5 s, TAHMİN). Paused time is the viewer's choice and not capped.

Picture notes: step 4's picture also shows dimmed crate/stock lines below the ring, from op-3's open counting areas; the tour highlights only the day buttons and the «Δεν κόβονται» line. Step 6's picture is cropped below the Hindi review notice.

Pictures (375×812, season Demo, mock overlay drawn only in the picture, NOT the proposed design): `docs/design/v2/shots/op-9-step-{1..8}-375.png`.

What each step says in one line (the problem it answers) and the Greek drafts are in the Turkish document, sections 2 and 3. Things deliberately left out: opening the spray or harvest form (no write until save, but the tour would have to hand over touch permission), crate totals (op-3: 6 counting errors open, `docs/measurement/SKOR.md`; op-2: no crate count on the first screen of either Σήμερα), any «yield/profit» wording (nothing in the app).

## 2. Findings from the survey (all KANIT unless marked)

1. **Nothing like this exists.** `Onboarding.tsx` (3 text cards, owner first run, local seen-flag in `localStorage`, `useOnboarding`) is the only guided surface and does not point at real screens. `install-guide.spec.ts`, `demo-guide.spec.ts`, `src/db/demo-guide.ts` are about the install sheet and the Demo's seed data, not a tour. No coach-mark layer, no `inert` use, no focus-trap helper outside `DetailSheet.tsx`.
2. **Two Demos, and the tour needs the season one.** Classic Demo («Φόρτωση επίδειξης», `MoreSettings.tsx:55`) and season Demo («…πλήρης σεζόν», `:56`; marks itself with the setting `demo_season:<DEMO_FARM_ID>`, `db/demo-season/load.ts:85`, also read by `DemoPhotos.tsx:12`). Same clock, classic: `rei-line` 0, planned jobs 0, `loads-nocut` 0, dispatch clients 0 (3 `tomorrow-row`s). Season: `rei-line` 1, `urgent` 1, `cut` 11, `loads-nocut` 1, worker job 1 overdue. So steps 1, half of 4, 5 and 6 would be empty on the classic Demo.
3. **The Demo ages.** Season Demo loaded at T0 (20 Nov 10:30Z), page reloaded with the clock moved: `rei-line` count 1 at T0 and +6 h, **0 at +1 d, +3 d, +8 d**; `urgent`, `cut` (11), `today-held`, `today-register`, `jobs-overdue` stay 1/11/1/1/1; overdue jobs grow (2 → 5 → 6). The Demo's seed dates are relative to the day it was loaded (`applySeason(db, athensToday())`, `demo-load.ts:26`). So a tour that starts on yesterday's Demo has no re-entry line: step 1 (and the worker's red lock row) would be missing. Consequence: either the tour starts by reloading the season Demo (existing loader, Demo rows only) or it skips steps whose anchor is absent. (TAHMİN: a sales run on a Demo loaded days earlier is the normal case.)
4. **First-load budget is almost used up.** `index.html` loads `/boot-watchdog.js` (630 B gzip) and `/assets/index-*.js` (198,261 B gzip): 198,891 B in total, against `first-load-budget.json` measured 195,983 → limit `min(floor(195,983 × 1.02), 209,000)` = 199,902: **headroom 1,011 B** (Node `gzipSync` over the files the spec reads; my build is `npm run build`, CI's is `VITE_DS_GALLERY=true npm run build`, so CI's number may differ; other PRs may have consumed it by the time a build PR lands: BİLİNMEYEN). The tour must therefore be a lazy chunk and the only first-load cost an entry row plus one label. The absolute cap (209,000) never rises (spec header, DECISIONS 2026-11-23, 2026-12-05); moving `measured` needs a dated DECISIONS row and Bora.
5. **Lazy chunks must still work offline in the first session.** Rule in `lazyScreen.tsx:5-12` and `warmLater` (`:14`, used by `db/index.ts:64-66` for `demo-load`): everything lazy is imported right after the first screen while online, and the service worker precaches `**/*.js` (`vite.config.ts` `globPatterns`). Demo writes are never queued or sent (`repo/index.ts:87` and `:96` skip `farm_id === DEMO_FARM_ID`; settings at `:107`; `sync/golive.ts:38`), so step 8 must not say records «go when signal returns». Tested today: `lazy-screens-offline.spec.ts` (only the Άλλα lazy screens open after the signal is cut) and `offline-chip-no-overlap.spec.ts` (only that the offline chip overlaps nothing on Σήμερα); 13 tests passed with `PW_BROWSER=chromium PW_CHROMIUM_PATH=/usr/bin/google-chrome npx playwright test … --project=app` (CI runs WebKit).
6. **Strings checked by tests only if they sit in the scanned files.** `glossary.test.ts` runs the `banned` patterns over `dictionaries.el` only (el.json + ui.el.json, no `cx`/`tb`); `greek-register.test.ts:31` pins the scanned list to `['cx.el.json','el.json','tb.el.json','ui.el.json']`; `i18n-keys.test.ts:6-16` merges `tb` for key parity. Precedent for chunk-only texts: `tb.{el,tr,en}.json`, imported with the Σήμερα-B chunk (`TodayB.tsx:5,30`), no Hindi. A `tour.*.json` would escape the banned-word check (e.g. «ασφαλ») unless those three tests are extended in the same PR.
7. **Language switching is separable from storage.** `setWorkerLang` writes `localStorage.worker_lang` (`i18n/index.ts:62`); `restoreOwnerLang()` (`:64`) goes back to the owner's language; `lang.value` can be set in memory after `ensureLang('hi')`. So step 6 can show Hindi without persisting anything. (TAHMİN: the worker view re-reads a stored `worker_lang` when it mounts, so step 5 should set `lang.value='el'` in memory explicitly. Not verified.)
8. **The worker view writes one device setting.** `App.tsx:70-75`: a change of `workerView.value` writes `worker_view` (`{id, farm}`) or `null` (hata-145). The Demo-only row does exactly this today. A tour that enters the worker view writes the same key and must restore `workerView.value = undefined` on every exit path. A reload in the middle of step 5/6 leaves the phone on the worker view (the owner leaves with «Έξοδος», `worker-exit`): the same as today's Demo toggle. Tab changes already write `ui_state` (`App.tsx:81`).
9. **«Έγινε» is not one tap.** `job-done` (`WorkerApp.tsx:233`) opens a confirm form (start time, time, note, `job-confirm`, `:238-250`) and can be blocked by a re-entry lock (`doneBlocked`), so step 5 says «a confirm form opens; the dose cannot be changed».
9b. **Worker first-day card.** On first open of the worker view the data notice (`worker-data`, 591 px) is open and pushes the first job to y 996; `worker-data-ack` («Κατάλαβα») writes a «seen» flag, so the tour must scroll, never tap it.
10. **Hindi screens carry the unreviewed-translation notice** («Μετάφραση προς έλεγχο από φυσικό ομιλητή», `lang.review`; at the very top of the Hindi worker screen, above the crop of `op-9-step-6-375.png`, so not visible in that picture). All Hindi text is «προς έλεγχο» (glossary Hindi section).
11. **The register shows a draft.** `register.draft`: «ΠΡΟΣΧΕΔΙΟ – το ετοίμασε η εφαρμογή, δεν είναι υπογεγραμμένο…» and «10 εγγραφές χρειάζονται συμπλήρωση». Correct under safety rule 2 (the app never signs), but visually an incomplete register.
12. **Layers.** z-index in use: app bar 5, FAB 6, offline note 10–11, sheet layer 20 (`ds.css:164`), toast 30 (`styles.css:63`). The Demo strip is `position: sticky; z-index: 4` and «never dismissable» (`ds.css:135`, PLAN §3).
13. **Motion rules.** `docs/design/v2/PLAN.md` §3 and `ds/motion.css:1-2`: motion only confirms an action; forbidden: pulsing, blinking, loops, parallax, shimmer; reduced motion keeps ≤ 120 ms fades. A countdown ring would be a continuous animation: not proposed.
14. **Existing building blocks.** `x-mark` icon (`icons/Icon.tsx:23`), `ds-scrim`, `role="dialog" aria-modal` and an Escape stack in `DetailSheet.tsx`, `useBack(active, close)` (`backstack.ts:58`, back gesture closes), `lazyScreen`/`warmLater`, signals `tab` (`nav.ts:5`), `workerView` (`nav.ts:8`), `sheet` (`nav.ts:34`), `activeFarm`/`DEMO_FARM_ID`, `online`. No pause icon exists.

## 3. Build outline (no code is written in this phase)

### 3.1 Shape

- One lazy module `app/src/ui/tour/` (name TAHMİN): `steps.ts` (data: id, seconds, anchor selector list, navigation, caption keys), `TourLayer.tsx` (spotlight + caption card + controls), `controller.ts` (state machine, navigation, restore), `tour.css`, `tour.{el,tr,en}.json` (texts loaded with the chunk, `tb` precedent). The module is registered with `warmLater` so it is fetched with the other lazy chunks and precached.
- **Entry:** one `Row` in the Demo block of `MoreSettings.tsx`, rendered only while `activeFarm.value === DEMO_FARM_ID`, next to the existing Demo-only «Προβολή εργάτη» row (`:63`). It does `import('../tour')`. Nothing on Σήμερα, so the screen-height budgets (`screen-heights.spec.ts`, dv-1) and tap budgets (`tap-budgets.json`) cannot move. Alternatives (Demo strip button; card on Σήμερα) in the Turkish doc; the strip is «never dismissable» and a button there changes a protected element.
- **Start card** (not counted in the 120 s): title, one line, «Ξεκινάμε» / «Κλείσιμο». If decision 5(a) is taken it says the Demo will be reloaded; the tour then calls the existing `loadDemoSeason()` (`demo-load.ts:21`) which touches Demo rows only; no new write path.

### 3.2 Overlay behaviour

- A fixed layer (z-index 40, above toast) with: a scrim that **swallows every touch** (`pointer-events: auto` over the whole viewport), a cut-out ring around the union rectangle of the step's anchors (`box-shadow: 0 0 0 100vmax …` plus a 3 px ring; no animation), and a caption card. The card goes to the half of the screen the target is not in (rule: target centre in the upper half → card at the bottom above the tab bar, else at the top under the Demo strip). Card ≤ 160 px.
- The tour drives the app itself: it sets `tab.value`, clicks the real rows (`open-register`, `open-settings`, `open-worker-view`) with `element.click()` and scrolls the anchor into view; it waits (≤ 3 s, `MutationObserver` + a 2-frame stability check, because Σήμερα grows in stages, see `helpers/settle.ts` `settleLayout`) for the anchor; if the anchor never appears the step is **skipped, never faked**.
- Controls: «Επόμενο» (≥ 56 px; 72 px while the worker view is under the layer, kurallar 7), «Παύση», «Κλείσιμο» (`x-mark`, ≥ 56 px, always visible, never covered by the card or the notch). Static step indicator (n/8), no countdown. Auto-advance after the step's seconds unless paused; `prefers-reduced-motion: reduce` starts paused and uses no smooth scrolling.
- Close from any step: «Κλείσιμο», Escape (join the Escape stack of `DetailSheet.tsx`), the back gesture (`useBack`), `activeFarm` leaving the Demo (same trigger as hata-115, `App.tsx:100-108`), the tour module throwing (error boundary closes it). Closing always runs one `restore()`: `workerView.value = undefined`, `restoreOwnerLang()`, remove the layer, land on Σήμερα.
- Accessibility: layer is `role="dialog" aria-modal="true"` with the caption in `aria-live="polite"`; `main` and `nav.tabs` get `inert` while open (iOS ≥ 15.5; older: the scrim still swallows touch, TAHMİN; Bora's iOS version: BİLİNMEYEN); focus goes to «Επόμενο» on each step and back to the entry row on close.
- Widths 320–430: card `left/right: 16px`, text ≥ 14 px (UX bar `ux-bar.spec.ts`), no horizontal scroll.

### 3.3 Hard constraints and how each is held

| Constraint | Mechanism | Proof (test, see 3.5) |
|---|---|---|
| Only in the Demo | entry row gated on `activeFarm === DEMO_FARM_ID`; controller re-checks on every step and on every `activeFarm` change; no route/hash opens it | T1 |
| User starts and closes | no auto-start, no deep link, no query flag; close paths above | T1, T2 |
| No network | module imports no `fetch`, `XMLHttpRequest`, `sendBeacon`, `import()` of remote URLs; chunk and texts precached | T4 |
| No tracking | nothing stored (no seen/completed flag, no counters, no `localStorage` key) | T3, T4 |
| No data written | tour never calls `put*`/`repo` APIs; the scrim swallows taps; the only writes are the ones a tab change or the worker toggle already make (`ui_state`, `worker_view`), listed explicitly in the test; with decision 5(a) the existing season loader rewrites Demo rows only (real-farm rows asserted unchanged) | T3, T5 |
| Reduced motion | no CSS animation at all; scroll `behavior:'auto'`; starts paused | T6 |
| 320–430 px | layout rules above | T7 |
| First-load cap untouched | lazy chunk; entry ≈ 0.2–0.4 KB gzip (TAHMİN) vs headroom 1,011 B (KANIT) | T9 |

### 3.4 Size estimate (ESTIMATE, not measured)

- Lazy chunk: JS ≈ 2.5–3.5 KB gzip (engine ≈ 250 lines TSX/TS, 8 steps as data), CSS ≈ 0.6 KB, texts (≈ 24 strings × 3 languages ≈ 2.5 KB raw) ≈ 0.9 KB gzip: **≈ 4–5 KB gzip**. Comparables from this build (KANIT, `gzip -c dist/assets/…`): `OrdersTab` 3,009 B, `Register` 5,023 B, `tb.tr` 363 B.
- First load: entry row + dynamic import + one `ui.el.json` label ≈ 0.2–0.4 KB gzip (TAHMİN) against 1,011 B headroom (KANIT).
- Source lines for the build: ≈ 300 (engine) + 70 (CSS) + 70 (JSON) + 250 (tests) ≈ 700 → three PRs under the 450-line gate (TAHMİN): **B1** engine + entry + start card + step 1 + tests T1/T2/T3 (≈ 420); **B2** remaining 7 steps + texts + tests T4/T5/T8 (≈ 400); **B3** widths, axe, reduced motion, offline, budget checks T6/T7/T9 (≈ 250).

### 3.5 Test plan (red test first; every prohibition gets an escape attempt, kurallar 2)

Fixed clock 2026-11-20 12:30 Athens, season Demo, WebKit 375 px (CI) with 320/390/430 variants; reuse `helpers/clock`, `helpers/demo` (`loadDemoAndSettle('demo-season-load')`), `helpers/tabs`, `helpers/farm-day` (op-6).

- **T1 only in the Demo.** Real farm active (no Demo loaded): no entry row. Demo active: row present. Escape attempt: call the module's start function directly with the real farm active → refuses, no layer. Switch farm mid-tour → layer gone, state restored.
- **T2 closes anywhere.** For n in 1…8: start, advance to step n, press «Κλείσιμο» (and, in other runs, Escape and `page.goBack()`): layer gone, `activeFarm` Demo, `workerView` undefined, no sheet open, `lang` as before, focus on the entry row, `document.body` has no `inert` left.
- **T3 never changes data.** Before and after a full walk (and after a close at each step): all farm tables hash-equal (`parcels`, `plantings`, `job_*`, `jobs`, `harvests`, `stock_*`, `workers`, orders/customers settings), outbox count 0, `localStorage` equal (including `lang`, `worker_lang`, `onboarding_seen`); the only allowed settings differences are `ui_state` and `worker_view` (asserted to end as `null`). Escape attempts: tap the highlighted «Νέος ψεκασμός» / «Έγινε» / «Κοπή» through the scrim, press Tab/Enter from the keyboard, double-tap: no form opens, no record is written, the job stays open.
- **T4 no network, no tracking.** After the first online load: `context.setOffline(true)` (as `lazy-screens-offline.spec.ts`), `serviceWorkers: 'block'`; full walk; `page.on('request')` records 0 requests from the start tap to the end; static test: the tour sources contain none of `fetch`, `XMLHttpRequest`, `sendBeacon`, `navigator.`-based analytics, `localStorage.setItem`, `sessionStorage`, `indexedDB`, `putLocal`, `put(`.
- **T5 worker restore.** Walk steps 5–6 then close: `lang` back to the owner's, `worker_lang` untouched, `worker_view` null; reload mid-step-6 → documented existing behaviour (worker view stays, `worker-exit` works).
- **T6 reduced motion.** `emulateMedia({ reducedMotion: 'reduce' })`: tour starts paused; `document.getAnimations().length === 0` on every step (`settleMotion`).
- **T7 widths and layout.** At 320, 375, 390, 430: `scrollWidth ≤ width`; card inside the viewport; card rectangle and target rectangle do not intersect; target fully inside the ring; «Κλείσιμο» ≥ 56 × 56 (72 on worker steps); the Demo strip still visible above the scrim's cut-out.
- **T8 axe and UX bar.** `AxeBuilder` on each step with the layer open (no serious/critical); text ≥ 14 px; contrast of the card from tokens ≥ 7:1 (PLAN §3).
- **T9 budgets.** `first-load-budget.spec.ts` unchanged and green; a new assertion that no tour file is among the scripts in `index.html` and that the chunk is in the `sw.js` precache; `screen-heights.spec.ts` and `task-budgets.spec.ts` unchanged. Unit: steps count 6–9, `Σ seconds ≤ 120 000`, every step has el/tr/en texts, caption ≤ 60 characters, banned patterns and register checks run over `tour.el.json` (extend `glossary.test.ts` and the pinned list in `greek-register.test.ts:31`, merge into `i18n-keys.test.ts`).
- **T10 stale Demo.** Season Demo loaded, clock +2 days, start: with decision 5(a) the Demo is reloaded and step 1's anchor exists; with 5(b) step 1 is skipped (not faked) and the step count in the indicator follows.

### 3.6 Risks

1. **Layout settling.** Σήμερα grows in stages for ~0.5 s (q-2t, hata-109); measuring the anchor too early puts the ring in the wrong place. Mitigation above; flaky-risk on WebKit CI (TAHMİN).
2. **Selectors are `data-testid`s.** ~300 specs rely on them, so they are stable, but a redesign (op-2 Σήμερα choice, op-4 #1272, hata-164 #1275) moves anchors. The T-tests would catch a missing anchor; the storyboard may need small changes. Building the tour after those decisions is cheaper (TAHMİN).
3. **Programmatic clicks.** Navigating by `element.click()` on real rows bypasses nothing (the row's own handler runs) but depends on row presence; a skipped step is the failure mode, by design.
4. **`worker_view` write.** Cannot be avoided without a second worker renderer; accepted because the existing Demo toggle does the same (finding 8). If Bora wants zero writes outside the Demo's data, step 5–6 would have to become a picture (not proposed: a screenshot is stale on the first redesign).
5. **Hindi notice and the draft register** visible to a commercial audience (findings 10, 11): decisions 7 and 8 in the Turkish document.
6. **Headroom 1,011 B** may be gone before B1 (finding 4).
7. **Reading load.** The aim is no reading; captions are ≤ 3 words + one short sentence and each step has a visible target; whether a farmer understands without reading is **BİLİNMEYEN** until someone watches one use it (`docs/measurement/OLCUM.md` tour, 10 min with a worker, no name written).

## 4. What is not claimed

No time-to-understand, no farmer comprehension, no iPhone/Safari behaviour, no WebKit result (only Chromium here), no CI result for the budget number, no claim that the previews #1272 and #1275 or the op-2 choice will be approved. Previews appear in the Turkish document only as «if approved».

## 5. Decisions for Bora (full text and recommendations in the Turkish document, section 6)

1. Language(s) of the tour. 2. Entry point and name. 3. Greek captions (every word outside the glossary is listed). 4. Which 6–9 moments. 5. Start state: reload the season Demo every time, or run on what is there. 6. Auto-advance or tap-only. 7. Hindi step while the translation notice shows. 8. The register step (draft with 10 gaps). 9. The last step «Δουλεύει και χωρίς σήμα.» (existing `ui.onb.1.body`): keep it as «screens open without signal», or drop it. Offline queuing, worker use offline and sync are NOT tested here. 10. Build the tour, or record a screen video instead (no code).
