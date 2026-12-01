# QA review: offline work, sync and record preservation (Aloni, origin/main bc05bca, 2026-12-01)

Reviewer: QA (one of six). Everything below was run in **Chromium** (headless, `/usr/bin/google-chrome` → `/opt/pw-browsers/chromium`) against the production build (port 4812, service worker ON) and the e2e build (sync ON, mock backend by route interception, port 4813, service worker ON). **WebKit / iPhone Safari was not run**; every iPhone statement is marked *unverified* unless it cites CI. No production access, no Supabase tools, no repo changes.

Worktree: `$S/pe/wt-qa` (detached at `origin/main` = `bc05bca`). Scripts: `$S/pe/qa/scripts/`. Raw outputs and screenshots: `$S/pe/qa/out/`. (`$S` = `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad`.)

---

## 1. Architecture (as read)

1. **One write path** `app/src/repo/index.ts:83-100` `putMany`: the row and its outbox entry are written in one Dexie transaction; one phone transaction = one `group_id` (all-or-none on the server) and one value of a phone counter `op_seq` (`nextSeq`, :52-58). Demo-farm rows get **no** outbox entry (:96); `putSetting` skips Demo keys (:107); `putRpc` (:141) queues server calls (`rpc:complete_spray_job`, `rpc:claim_job`).
2. **Dexie schema** `app/src/db/schema.ts:7-17,56-78`: `outbox` (`op_id, farm_id, status`; status pending/acked/rejected/dismissed). Append-only tables are guarded by Dexie hooks (`repo/index.ts` `guardAppendOnly`).
3. **Engine** `app/src/sync/engine.ts`: `push` (:54-88) sends pending ops of the real farm in `seq` order, parents before children (`RANK`, :30), batches of 50 that never split a group; `applied`/`duplicate` → acked, anything else → rejected with the server's words. `pull` (:97-121) follows a cursor; `syncOnce` = push → photos → pull → weather.
4. **Runner** `app/src/sync/run.ts:27-64`: never overlaps, skips offline; rounds on start, on `online`, on `visibilitychange`, on a new outbox entry, and every 60 s (`sync/boot.ts:22`). Only the real farm is synced (`boot.ts:37`).
5. **Transport** `app/src/sync/http.ts`: PostgREST RPC `apply_ops`/`pull`; every call aborted after 30 s (`requestTimeout`, :9; hata-10). 4xx (except 401/408/429) = final refusal, 5xx/network = retry.
6. **Pull apply** `app/src/repo/sync-apply.ts:43-66`: a pulled row replaces the local row **whole**, unless this phone still has a pending/refused op for it (:58).
7. **Server** `supabase/migrations/0012_phone_contract.sql:35-77` `apply_one`: idempotent by `op_id` (`applied_ops`, :54-59); `update` = **whole-row** replace, missing nullable columns are emptied (:66-74); no version/base check.
8. **Marks / chip**: `sync/marks.ts`, `sync/chip.ts`, `ui/states.tsx:66-73` (`UnsyncedMark`), `sync/saved-where.ts`.
9. **Service worker** `app/vite.config.ts` (vite-plugin-pwa generateSW): `registerType:'prompt'`, no `skipWaiting`/`clientsClaim`, precache of all js/css/html/png/svg/woff2 (58 entries, 2.5 MB raw), `navigateFallback:/index.html`; map tiles and the Hindi font are runtime-cached.
10. **Mock server** `app/tests/e2e/helpers/mock-server.ts`: `page.route` answers; `apply_ops` stores each op's row as sent (:35-39), `pull` returns everything (:56-60). The `live` Playwright project **blocks service workers** (`app/playwright.config.ts:29`).
11. **Storage/backup**: `persist()` asked at start (`db/index.ts:47,49`), `persisted()` read only on the backup page (`ui/Backup.tsx:37-39`); backup = JSON download (`backup/export.ts`, `backup/download.ts`); restore in `repo/backup.ts:61-108`.

---

## 2. Findings (most severe first)

### F1 — data-loss — The same record edited on two phones: one edit disappears silently (ev-38 reproduced)
- **Evidence** (`qa-live-sync.spec.ts` test L5, mock server that mimics `apply_one`'s whole-row update):
  ```
  L5 offline edits: A renamed, B changed the area. A pending=1 B pending=1
  L5 after A synced, server parcel: {"name":"Χωράφι Ένα (νέο όνομα)"}
  L5 after B synced, server parcel: name=«Χωράφι Ένα» edits=["μέτρηση στο τηλέφωνο Β"]
  L5 phone A now shows: name=«Χωράφι Ένα» edits=["μέτρηση στο τηλέφωνο Β"]; list text contains new name: false;
     chip=«Ο συγχρονισμός δουλεύει · τελευταίος: 10:14 μ.μ.»; rejected marks=0
  ```
  Phone A's rename **and its own change-history entry** («μετονομασία στο τηλέφωνο Α») are gone from A, from B and from the server row; A's chip says sync works; no refusal mark.
- **Code**: whole-row update with no base check `supabase/migrations/0012_phone_contract.sql:66-74`; the pulled row overwrites A's copy once A's op is acked `app/src/repo/sync-apply.ts:58,62`; the edit trail lives inside the row (`app/src/records/edits.ts:35`), so it is overwritten with it. `docs/plan/TECH-SPEC.md:149` promises «per-field last-writer-wins … lost value goes to audit_log»: the code is whole-row, not per-field. The server's `audit_log` trigger (`0004_triggers_rls.sql:17-23`) should still hold the old row — *unverified on production*, and nothing in the app shows it.
- **Repro**: two owner phones on the same farm id, both offline; A renames a parcel (reason given), B changes its area; A comes online, then B; A's next round.
- **Fix needs**: a `base` (last-seen version) on update ops and a `conflict` answer the phone shows like a refusal — or real field-level merge; plus a red two-device test.

### F2 — data-loss (risk; iPhone behaviour *unverified*) — A backup counts as «done» the moment the download is triggered
- **Evidence**: `app/src/backup/export.ts:11-13` calls `downloadText(...)` (an `<a download>` click, `backup/download.ts:6-8`) and immediately `markBackupDone(db, now)`. Probe (`scripts/probe-storage.mjs`): `Σήμερα backup row after export: "<none>"` — the reminder disappears whatever happened to the file. The go-live wizard's «fresh backup» check reads the same timestamp (`ui/GoLive.tsx:28`).
- **Repro**: Άλλα → Αντίγραφο δεδομένων → Εξαγωγή; cancel the iPhone save/share sheet (or let a Home-Screen app fail the download); the Σήμερα row is gone and the next reminder comes 7 days later.
- **Fix needs**: confirm the save (share-sheet result, or a «Το αποθήκευσα» tap showing file name/size) before writing `last_backup_at`.

### F3 — farmer-effort (data-loss risk) — Storage persistence is asked but its answer is only shown on the backup page
- **Evidence**: `persist()` at start, result ignored (`app/src/db/index.ts:47,49`); `persisted()` is read only in `ui/Backup.tsx:37-39` → `backup/warnings.ts:13-18`. Chromium answered `persisted:false` (2a log); the warning «Το πρόγραμμα περιήγησης δεν εγγυάται ότι τα δεδομένα θα μείνουν…» and, with an iPhone user agent, «Προσθέστε την εφαρμογή στην Οθόνη Αφετηρίας: αλλιώς το iPhone μπορεί να διαγράψει τα δεδομένα της» appear **only** on Άλλα → Αντίγραφο δεδομένων. Σήμερα shows (iPhone Safari, not installed) the install card «Βάλτε το Aloni στην αρχική οθόνη · 5 απλά βήματα, με εικόνες» (`ui/Today.tsx:200,206`) without the reason, and the backup row only when there is no backup or it is older than 7 days (`backup/warnings.ts:2-10`).
- **Safari 7-day eviction**: **to verify** — webkit.org did not resolve from this session (DNS blocked). The repo's own research note cites WebKit post 14403: Home Screen apps exempt from the 7-day cap but evicted under low storage/disuse (`docs/research/2026-11-28-product-research.md:73`) — not checked by me. What Aloni does about it: asks `persist()`, nudges install on Σήμερα (iPhone Safari only), warns on the backup page, reminds to back up after 7 days, requires a fresh backup before go-live. What it does not do: say on Σήμερα *why* installing matters, or warn when `persisted()` is false.
- **Fix needs**: one Σήμερα line when not installed / not persisted, with the reason, linking to the backup page.

### F4 — farmer-effort — «N μη συγχρονισμένα» counts technical operations, not the farmer's records
- **Evidence** (L1): after 5 actions offline (harvest, job, customer, order, spray) the chip read `Εκτός σύνδεσης · 9 μη συγχρονισμένα`; outbox: `["8:job_harvest","9:jobs","9:job_plantings","10:customers","11:customer_orders","12:jobs","12:job_plantings","12:job_spray","12:stock_movements"]`. `pendingOps.value = rows.length` of pending outbox rows (`app/src/repo/index.ts:128`), shown by `sync/chip.ts:15`. One spray = 4 ops. «μη συγχρονισμένα» is jargon for a farmer.
- **Fix needs**: count distinct records (or groups, `group_id`/`seq`) and use plain words («5 εγγραφές περιμένουν σήμα»).

### F5 — farmer-effort — No per-record «στάλθηκε» mark on harvests, jobs or orders
- **Evidence**: `UnsyncedMark` is rendered only in `ui/Parcels.tsx:79`, `ui/Sprays.tsx:118`, `ui/CropPlantings.tsx:31`, `ui/Stock.tsx:90`, `ui/StockLots.tsx:96`, `ui/LabelUses.tsx:87`, `ui/Analyses.tsx:79`. L1 after the queue drained: `history marks after drain: phone=0 sent=1 rejected=0` — the spray says «στάλθηκε», the harvest row has nothing (screenshot `out/L1-history-after-drain.png`). Only the global chip tells the farmer a harvest or an order reached the server.
- **Fix needs**: render `UnsyncedMark` on harvest, job and customer-order rows.

### F6 — farmer-effort (minor) — After a failure the next try waits for the 1-minute timer; a hung request looks calm for 30 s
- **Evidence**: L1 (500 then ok): `retry after 500 drained the queue in 59 s without any user action`; chip during the failure `9 μη συγχρονισμένα · Δεν στάλθηκε. Θα ξαναδοκιμάσουμε.` L2a (request never answered): chip at 2 s/15 s/29 s `1 μη συγχρονισμένο · τελευταίος: 10:10 μ.μ.`; error shown after 31 s; sent 29 s later. hata-10's fix works (`sync/http.ts:9-17`), the round cadence is `sync/boot.ts:22` + `sync/run.ts:57-60`.
- **Fix needs**: a short back-off retry (e.g. 5/15/30 s) after a failed round and a «στέλνεται…» state while a round is running.

### F7 — farmer-effort (performance) — First install precaches the map library the farmer may never open
- **Evidence**: precache 58 entries, 2 551 KB raw ≈ **761 KB** to transfer (gzip text, raw png/woff2), of which `maplibre-gl` 263 KB, `shapes` 72 KB, `terra-draw` 45 KB (calc from `dist/sw.js`; `vite.config.ts` globPatterns `**/*.{js,css,…}`). At Fast-3G bandwidth that is ≈ 4.3 s of transfer after the first screen before offline is fully ready (latency not counted; the SW is not throttled by my CDP script, so this is a calculation, not a measurement).
- **Fix needs**: exclude the map chunks from the precache (runtime-cache them on first map open, as the Hindi font already is).

### F8 — cosmetic — The offline chip covers the screen title and content
- **Evidence** (`scripts/probe-chip-overlap.mjs`, Demo, offline): scroll 0 `chip:[109,8,266,44] h1:[16,9,239,43] under:["Εκτός σύνδεσης","Σήμερα"]` — «Σήμερα» reads «Σήμερ» (`out/chip-overlap-0.png`); scroll 300 it also covers «Αρχείο ψεκασμών: 7 εγγραφές …» (`out/L1-offline-after-records.png` shows the same over a card).
- **Fix needs**: give the chip its own row in the app bar (no overlay).

### Verified working (no finding)
| Check | Result | Evidence |
|---|---|---|
| 2a Offline cold start (fresh browser process, same profile) after one online visit | shell in 262–509 ms; 5/5 tabs; 8/8 Άλλα screens (register, stock, money, workers, weekly report, photos, info, settings); parcel/planting/product forms (empty farm); spray/harvest/job/quick-add/history/weather (Demo); Demo can be **loaded** offline; 0 console errors, 0 failed requests | `out/2a.log`, `qa-prod-offline.spec.ts` 2a ✓ |
| 2b Records offline, production build: spray + job + lot movement | survive offline reload and browser close + offline reopen; counts identical `{"job_spray":1,"jobs":1,"stock_movements":2,"outbox":13}`; line «Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί όταν συνδεθεί λογαριασμός.» | `out/2b.log` ✓ |
| 2b/2c Live build: harvest, job, customer, order, spray offline | survive offline reload and close/reopen (`{"spray":1,"harvest":1,"pending":9}`); line «Αποθηκεύτηκε · θα σταλεί όταν έχει σήμα»; nothing sent while offline | `out/L1.log` ✓ |
| Sent once, in order | 9 queued → 9 answered, **0 duplicates**, order by phone counter non-decreasing, parents first (`9:jobs` before `9:job_plantings`) | L1 |
| Retry after 500 | the same 9 op_ids re-sent (two failed rounds carried 18 op copies, all re-used ids) | L1 |
| Answer lost after the server applied | re-sent with the **same op_id**, counted once (`duplicate`) | L2b |
| Double tap on save (hata-12) | one record each: harvest, job, customer, order, spray, parcel | L3 `{"harvest":"1","job":"1","customer":"1","order":"1","spray":"1","parcel":"1"}` |
| 2f Demo isolation (signed in, sync on, offline then online) | Demo customer + Demo worker «Έγινε» written offline; outbox entries with the Demo id = 0; ops sent with the Demo id = 0; server rows with the Demo id = 0; no RPC | L4. Code layers: `repo/index.ts:96,107`; `sync/boot.ts:37`; `sync/engine.ts:55`; `sync/golive.ts:38`. Note: `putRpc` (`repo/index.ts:141`) has no Demo guard of its own; its callers check `real` (`ui/WorkerApp.tsx:98,143`). |

---

## 3. Test health of the daily flows

| Flow | Unit (file) | E2E (file:line) | NOT covered |
|---|---|---|---|
| Harvest record | `phone-gate.test.ts` (6), `planned-harvest.test.ts` (6), `backup-records.test.ts`, `from-server.test.ts`, `phone-contract.test.ts` | `harvest.spec.ts:10,26,56,82`; `harvest-steps.spec.ts:6,25`; `harvest-destination(-server).spec.ts`; offline + reload `hardening.spec.ts:51-78`, `saved-where.spec.ts:8`; worker → owner via server `live-worker-flow.spec.ts:11` | owner harvest reaching the server; per-record sent mark (F5); close/reopen |
| Spray record | `spray.test.ts` (38), `refused-sprays.test.ts`, `phone-contract.test.ts` | `spray.spec.ts:11` (offline + reload), `:59,:122,:171,:205`; `spray-more.spec.ts:7`; `spray-steps.spec.ts:7` | **no live spec saves an owner spray and checks the server** (only via go-live or the worker RPC); spray after a pull (see T2) |
| Job done (owner) | `worker-jobs.test.ts` (6), `job-*.test.ts` | owner «done» = a spray record (`spray/spray.ts:115`); `today-done.spec.ts:8,46`; `job-assign.spec.ts:6` | offline → online for an assigned job |
| Job done (worker) | `held.test.ts` (4), `worker-remote.test.ts` (2), `sync-engine.test.ts:93` | `worker-view.spec.ts:7` (Demo, 10 s hold); `held-actions.spec.ts:23,46`; `live-worker.spec.ts:52` (offline → online, sent once); `live-job-cycle.spec.ts:7` | real-farm «Έγινε» offline **then app closed** (held → outbox at next start → sync) |
| Order entry | `customer-orders.test.ts` (10), `orders.test.ts` (13), `owner-records-mode.test.ts` | `customers.spec.ts:6,39`; `live-owner-records.spec.ts:11` (online only); `owner-records-server.spec.ts:12` | offline order → online; sent mark (F5) |
| PHI/REI display | `rei-today.test.ts` (8), `phone-gate.test.ts`, rules-core suite (231) | `rei-today.spec.ts:6,15`; `worker-rei.spec.ts:19,35,53`; `harvest.spec.ts:26,56`; `worker-view.spec.ts:117,150` | PHI of a label that came back from the server in e2e (T2); clock-skew (hata-13) only unit-tested |
| Offline queue | `sync-engine.test.ts` (13), `sync-run.test.ts` (6), `sync-timeout.test.ts` (4), `sync-marks.test.ts` (3), `sync-chip.test.ts` (12), `golive.test.ts` (10) | `live-sync-marks.spec.ts:43,59`; `live-worker.spec.ts:52`; `saved-where.spec.ts:8,31,45`; `live-signedout-chip.spec.ts:43,66`; `live-golive.spec.ts:53,77,89,106` | **sync + service worker together** (T1); 500 retry and hang end-to-end; two-device conflict (F1); demo isolation e2e while signed in |
| Backup | `backup.test.ts` (10), `backup-sync.test.ts` (6), `backup-records*.test.ts`, `backup-demo-keys.test.ts`, `warnings.test.ts` (12), `ios.test.ts` (4) | `backup.spec.ts:7`; `backup-row.spec.ts:17,34`; `restore-drill.spec.ts:26`; `live-golive.spec.ts:89` | whether the file was really saved (F2); warnings on Σήμερα (F3) |

**Test-health findings**
- **T1 (coverage)** — The `live` project blocks the service worker (`app/playwright.config.ts:29`), so no e2e exercises sync together with an offline reload or cold start. My L1 did (Chromium) and it worked.
- **T2 (safety, test gap; safe direction)** — The mock server echoes the phone's own row shape (`mock-server.ts:35-39`); on pull, `fromServer` expects the server's `sign_off_by/on/fingerprint` columns and deletes `sign_off` otherwise (`repo/from-server.ts:61-65`). Result in L1: after go-live the signed label read «Χωρίς υπογραφή γεωπόνου … Άγνωστη αναμονή» (`out/L1-history-after-drain.png`). This is a **mock artifact** (the real `apply_one` normalises label rows, `0012:48`), but it means the live e2e suite cannot test a signed PHI after a sync; `phone-contract.test.ts` covers the shape at unit level only.
- **T3 (flaky, low)** — `tests/unit/lint-guards.test.ts:31` (first file, `dose/any.ts`) timed out at Vitest's default 5 s while the machine was busy; alone it passes 27/27 in 2.6 s. The first ESLint start pays the whole cost.
- **T4 (environment)** — `backup.spec.ts:31` hard-codes `http://localhost:4173` for the second phone; on a shared machine it hit another build. With the port adapted (copy in `scripts/repo-copy/`) it passes 1/1.

### Runs on this machine (Chromium)
- **Vitest (app)**: 201 files, **1 376 passed, 1 failed, 18 skipped** (the failure = T3; rerun alone 27/27 ✓). **rules-core**: 16 files, **231 passed, 6 skipped**. Log `out/../vitest.log`.
- **Repo e2e, offline/sync-related specs** (33 spec filters, 94 tests, `scripts/playwright.repo-chromium.config.ts`, ports 4816/4174): **78 passed, 14 failed, 2 skipped**. All 14 failures are Chromium/environment, not app behaviour:
  - 9 fail only at the final «no console errors» check because Chromium fetches the favicon `/icon-192.png` outside the service worker while offline (`net::ERR_INTERNET_DISCONNECTED`; other specs already filter it, e.g. `lazy-screens-offline.spec.ts:40`): `hardening.spec.ts:22,51`, `plantings.spec.ts:17`, `products.spec.ts:8`, `saved-where.spec.ts:8,45`, `spray.spec.ts:11`, `stock.spec.ts:19`, `workers.spec.ts:4`.
  - 4 × `live-golive.spec.ts:53,77,89,106`: `page.reload: net::ERR_ABORTED` — deterministic in Chromium: the form closes with `history.back()` (`ui/backstack.ts:31`) right after save and the pending traversal cancels the test's reload (`scripts/probe-reload-abort.mjs`). These pass in CI WebKit.
  - 1 × `backup.spec.ts:7` = T4 (passes with the port adapted).
- **QA scripts**: `qa-prod-offline.spec.ts` 2/2 ✓; `qa-live-sync.spec.ts` L1–L5 5/5 ✓ (L5 passes because it *records* the loss; the loss is F1).

### CI on main (last 30 runs of «CI», 2026-12-01 07:00Z → 20:07Z, REST API; `scripts/ci-flaky.sh`, `out/ci/`)
- 29 finished: 26 success, **3 failure**; 1 still running. No workflow re-runs (all `run_attempt` = 1).
  - `f5a1008`: e2e shard 1 — `fab-overlap.spec.ts:46` failed twice.
  - `de811ce`: e2e shard 1 — `analyses.spec.ts:74` (UX bar) failed twice.
  - `832d3c4`: `sql` job — `supabase/tests/contract.sh: line 14: echo: write error: Broken pipe`, exit 1.
- **Flaky (failed, passed on Playwright's one retry)**: **33 occurrences in 87 e2e shard jobs, 21 distinct tests**:
  `spray-more.spec.ts:7` ×4 · `dv-10-loads-line.spec.ts:57` ×4 (12:00 Athens switch) · `fab-overlap.spec.ts:46` ×3 (+1 hard fail) · `dt-5-forms.spec.ts:15` ×3 · `register-v2.spec.ts:20` ×2 · `ar-20-job-detail.spec.ts:80` ×2 · ×1 each: `weekly-jobs:32`, `type-v2:32`, `today-sheets:8`, `owner-records-server:12`, `money-owed:7`, `live-job-cycle:7`, `live-auth:54`, `hata-35-wx-none-target:7`, `hardening:22` (Demo offline), `dv-11-orders-tab:19`, `dt-6-icons:15`, `dt-5-forms:94`, `dt-3-numbers:9`, `back-gesture:19`, `analyses:74` (+1 hard fail).
  - Daily-flow tests among them: spray form (`spray-more` ×4), job done (`live-job-cycle`), orders (`owner-records-server`, `dv-11-orders-tab`), offline (`hardening:22`). `harvest.spec.ts` sets `retries: 0` (`harvest.spec.ts:8`) and never failed in these 30 runs.

---

## 4. Speed on a mid-range phone — **Chromium emulation, not an iPhone**
Conditions: CPU 4× slower (`Emulation.setCPUThrottlingRate`), DevTools «Fast 3G» (562.5 ms RTT, 1.44 Mbit/s down, 0.675 Mbit/s up), 375×812, production build served gzip by `vite preview`. «Real content» = h1 «Σήμερα» plus the screen body (empty state, or Today counts/cut block for the Demo). 3 runs each (`scripts/perf-throttled.mjs`, `out/perf.json`).

| Case | Σήμερα with content (ms, 3 runs) | median | FCP median | JS / CSS transferred | requests |
|---|---|---:|---:|---|---:|
| Cold: new phone, no cache, no SW, empty farm | 2952 · 2952 · 3003 | **2 952** | 2 012 | **219 KB / 15 KB** (gzip; 243 KB total) | 18 |
| Warm: SW-controlled, empty farm (browser reopened) | 715 · 651 · 686 | **686** | 172 | 0 / 0 (all from SW cache) | 35 |
| Warm: SW-controlled, Demo farm data | 651 · 760 · 635 | **651** | 328 | 0 / 0 | 36 |

First-screen bundle from `dist/index.html`: 666 KB raw JS = 202 KB gzip; CSS 14 KB gzip; all JS 638 KB gzip. After the first screen the SW precache (≈ 761 KB, F7) downloads in the background; that download was not throttled in this emulation.

---

## 5. What I could not test, and why
- **WebKit / iPhone Safari** (only Chromium locally, by instruction): real `persist()` answers, eviction, `<a download>` in a Home-Screen app (F2), sticky-chip rendering, real CPU/radio. CI runs WebKit; CI evidence used only for flakiness.
- **Safari 7-day storage policy**: webkit.org did not resolve from this session (network allowlist). Marked *to verify*; the host would have to be allowed in the session's network settings.
- **Real Supabase server** (rule: never touch production): F1 uses a mock that reproduces `apply_one`'s whole-row update as read in SQL; recovery from `audit_log` unverified.
- **Service-worker precache under throttling**: CDP throttling applied to the page target only; F7's 4.3 s is a calculation.
- **Worker phone offline + app closed + sync** on a real farm, **photo upload** offline/online, and **refused records** beyond what the repo specs cover: not run (time).
- Two Chromium-only harness effects (favicon fetch offline, reload vs `history.back()`) prevented 13 repo e2e tests from reaching a clean end locally; their earlier steps passed.

Servers on 4812, 4813, 4816 and 4174 are stopped. The worktree `$S/pe/wt-qa` is left in place for re-checks.
