# REPORT.md — software developer review: the operational chain, duplicated logic, Σήμερα, process, costs

Reviewer: software developer (one of six). Read-only review of `origin/main` at `bc05bca` (2026-12-01 18:45 UTC, #912), in a scratch worktree.
All paths below are relative to the repo root. `file:line` refers to that commit. No commits, PRs, production access or Supabase tools were used.
The goal I measured against is Bora's new one: **less time and energy on daily operations, not more features**.

Method notes
- The code was read by hand. Claims about disagreeing numbers were checked with a scratch Vitest file in the worktree (5 tests, all pass, so the disagreements are real). I also ran a timing script over the full Demo season. Copies of both: `pe/dev/zz-review-dup.test.ts` and `pe/dev/zz-review-bench.test.ts`. They are not committed anywhere.
- To measure history, the clone was shallow (42 commits). I ran `git fetch --unshallow origin main` in `/home/user/aloni`. That added objects only. No branch, checkout or working tree was touched.

---

## 1. The operational chain in code and data

### 1.1 Chain map

| Step | Dexie store (phone) | SQL table (server) | Key fields / ids | Links to |
|---|---|---|---|---|
| Planting | `plantings` (`app/src/db/schema.ts:63`) | `plantings` (`supabase/migrations/0002_master_data.sql:33`) | `crop_id`, `parcel_id`, `status` planned/growing/harvesting/finished, `sown_on`, `area_str` | crop, parcel. **No link to orders** (orders know only a crop slug). |
| Order (3 sources merged at read time into one `KlouvesOrders` shape, `app/src/orders/klouves.ts:8-16`) | (a) Κλούβες import: `settings` keys `klouves_orders:<farm>` and `klouves_cropmap:<farm>` (`app/src/orders/store.ts:10-12`), **phone only**. (b) Own orders before 0037: the same settings key under client `own:<id>` (`app/src/orders/customers.ts:10-11`). (c) Own orders after 0037: `customer_orders` (`schema.ts:74`). | (a)+(b): none. `orders_weekly` (`0003_operations.sql:172`) exists, and TECH-SPEC §7 says the import goes there (`docs/plan/TECH-SPEC.md:198`), but the app never writes or reads it (only `app/src/db/import-demo.ts:23` for the Demo). (c) `customer_orders` (`0037_owner_records.sql:49-62`): `customer_id`, `crop_id`, `crates_str` (whole), `for_day`, `status` open/sent/cancelled. Owner only (RLS). | Order→crop: through a hand-made product→slug map for imports (`klouves.ts:72-80`, `app/src/ui/Orders.tsx:46-49`), and through `crop_id` for own orders. `loadOrders` merges (c) into the import shape (`store.ts:14-33`). |
| Job / assignment | `jobs`, `job_plantings` (`schema.ts:63,72`) | `jobs` (`0003:26`, `kind` allows `harvest`, `0003:30`), `job_plantings` (`0003:45`) | `kind`, `status`, `planned_for`, `worker_id`, `product_id`, `dose_str` | planting (via `job_plantings`), worker. **The only job builder writes `kind:'spray'`** (`app/src/spray/plan.ts:36`; `JobForm.tsx:20` says «The owner plans a spray»). No job→order link. |
| Harvest / cut | `job_harvest` (`schema.ts:72`), plus the phone-only `harvest_dest:<farm>` (destination, receiver name/phone; `app/src/stock/destination.ts:4-20`) | `job_harvest` (`0003:98`; `crates_str`, `harvested_at` in `0007:57-59`; `cut_by` in `0031:8`; `destination` store/direct in `0036`). Append-only (`app/src/repo/index.ts:11`). | `planting_id`, `crates_str`, `harvested_at`, `cut_by`, `destination`, `job_id` (nullable since `0007:57`) | planting, worker. **`job_id` is never set** (`app/src/spray/harvest.ts:82` builds the row without it). **No order/customer link.** **No correction path**: there is no `amends_id`, unlike `job_spray` (`0011_agri_records.sql:14-15`). |
| Store (crate stock) | No table. Computed by `storeStock` (`app/src/stock/store-stock.ts:18-40`) = Σ store-destination harvests − Σ «Φορτώθηκε». The «Φορτώθηκε» records live in `settings` `store_out:<farm>`, **phone only** (`app/src/stock/store-out.ts:4-28`). | none | slug, day | Harvest→store only through `destination`. The owner's form does **not** require a destination (`app/src/ui/HarvestForm.tsx:86` checks it only when `big`, i.e. the worker form), so the owner's harvests fall into «unknown» and never count in the store (`store-stock.ts:28-32`). |
| Dispatch / delivery | «Φορτώθηκε» toggle per client × crop × day (`app/src/ui/TomorrowSheet.tsx:37-41,47`) → `store_out` (phone only). «Undo» **deletes** the record (`store-out.ts:18-22`). A driver text is copied (`app/src/orders/dispatch.ts:39-50`). | **No dispatch record.** `customer_orders.status='sent'` exists in SQL but is **never written**: the builder always writes `'open'` (`app/src/owner-records/records.ts:26`), and the only write sites are inserts (`app/src/ui/Customers.tsx:99`, `app/src/owner-records/migrate.ts:27`). No SQL migration mentions dispatch, delivery or loading. | day\|client\|slug key (`store-out.ts:8`) | One-way. Loading reduces the store on the phone that tapped it and nowhere else. It does **not** change the order, the board gap or the money. |
| Client statement / money | `settings` `money:<farm>`, **phone only** (`app/src/money/ledger.ts:7,203-226`). Append-only entries: `customer` (id), `crop` (slug), `crates`, `owed`. | none (an «F6» server table is planned, not written) | customer id, crop slug, crates, cents | **No link to orders or loads.** A sale is typed by hand (`app/src/ui/Money.tsx:146-159`). The only help is a last-price suggestion (`ledger.ts:102-106`, `Money.tsx:153`). The only statement is «owed per customer» (`ledger.ts:117`). |

**Κλούβες (`reference/klouves`).** Aloni reads the Κλούβες **backup file** by hand: once, one way, nothing written back (`klouves.ts:3`). TECH-SPEC §7 plans A (JSON import → `orders_weekly`), then B (push API), then C (merge) (`TECH-SPEC.md:198-202`). Only half of A exists, and the import is stored in phone settings, not in `orders_weekly`.
- The Κλούβες day record is `{orders, pos, done}` (`reference/klouves/index.html`, `emptyDay`). `done` is its own per-product «έτοιμο/hazır» tick. `parseBackup` keeps only `orders` (`klouves.ts:47-64`), so the farmer's «prepared» marks in Κλούβες are lost, and he marks loads again in Aloni.
- Aloni also has its own order entry (`customer_orders`). If the same customer's order is in both, it is **summed**: `customerWeek` adds the `own:<id>` and plain ids together (`customers.ts:44-55`), and `tomorrowBoard` adds every client (`app/src/orders/tomorrow.ts:42-61`).

**Screens that compute from the chain**

| Screen | What it computes | Code |
|---|---|---|
| Σήμερα → Κοπή block | free / held / unknown plantings (harvest gate) | `app/src/ui/Today.tsx:119-142`, `app/src/summary/cutlist.ts:25-47` |
| Σήμερα → loads line «Για αύριο λείπουν N κλούβες» | ordered(day) − cut today | `app/src/ui/LoadsBoard.tsx:35-49,55-70` |
| Σήμερα → «Τι έγινε / Έγιναν σήμερα» | today's records with destination | `app/src/summary/today.ts:85-103`, `app/src/ui/TodayDone.tsx` |
| Παραγγελίες tab (`app/src/ui/OrdersTab.tsx:30-42`) | inline loads board; dispatch per client (`Orders.tsx:59`); store per crop + «Αύριο φεύγουν: N» (`app/src/ui/StoreStock.tsx:34-60`); 7-day crates tile (`OrdersTab.tsx:17-27`); per-crop week vs last week, free plantings, «κόπηκαν σε 7 ημέρες» (`Orders.tsx:53-57,119-131`); four-week table (`Orders.tsx:63-65,102-116`) | as listed |
| Crop drill-in «Αύριο φεύγουν» | clients, store left, gap, Φορτώθηκε, driver text | `TomorrowSheet.tsx:21-56` |
| Πελάτες | crates this week per customer; that customer's orders | `Customers.tsx:41-45`, `Customers.tsx:90` |
| Ταμείο | owed per customer; last price per crate | `Money.tsx:90`, `Money.tsx:153-154` |

### 1.2 Missing or one-way links (all with evidence above)

| # | Link | State |
|---|---|---|
| L1 | Load / delivery → server | **Missing.** «Φορτώθηκε» is phone-only and deletable. `customer_orders.status='sent'` is never written. Κλούβες `done` is dropped. |
| L2 | Order / load → money | **Missing.** Customer, crop and crates are typed again in Ταμείο. There is no per-customer statement of delivered against paid. |
| L3 | Harvest → order | **Missing.** There is no customer/order on a harvest; `0036` says the buyer is not stored there. The gap «missing N» has **two different formulas** (§2 D1). |
| L4 | Harvest → its correction | **Missing.** `job_harvest` has no amends. A mistyped «30» instead of «3» stays forever in store, gap, 7-day, yield and season-target numbers. The owner's form can also save a harvest with no destination (unknown). |
| L5 | Job → harvest, and order → job | **One-way / inferred.** Only spray jobs can be planned. `job_harvest.job_id` is never set. `jobDetail` *guesses* a job's harvests as «same plantings, on or after the planned day» (`app/src/summary/jobs.ts:66`). A worker cannot see orders (0037 owner-only RLS). The only way to tell a worker «cut 12 spinach» is a free-text day note (0039). |
| L6 | Κλούβες → server | **One-way, phone only.** The import sits in `settings`, not in `orders_weekly`. A second owner phone or a lost phone means no orders. The `orders_weekly` table and Dexie store are dead schema. |
| L7 | Order → correction / cancel | **Missing in the UI.** `status:'cancelled'` is filtered out (`store.ts:22`) but nothing ever writes it. A wrong own order cannot be fixed. |
| L8 | Load → store (the one link that exists) | **Phone-local only.** It works only on the phone that tapped «Φορτώθηκε». Direct-dispatch harvests never meet an order. |

Already queued items that touch these: `dv-24` (cut row → harvest form, `takimlar/aloni-gelistirme/durum.json:1316`); `ar-1a/1b/1c/1d` (cut-today page, worker cut card, SQL target column; `durum.json:1869,1880,1891,2062`); `ar-5a/5b` (customer statement; `:1902,1913`); `ar-6a` (copy last week's orders; `:1924`); `ev-49` (money from order, part 2 ~250 lines; `:1757`); `dv-37` (one add path; `:2100`); `tp-14` (worker destination optional; `:2137`).

---

## 2. Duplicated logic: the same fact computed in more than one place

The PHI/REI «free to cut» fact is **not** duplicated in the app. Every screen goes through `harvestGate` (`app/src/spray/harvest.ts:35`): `cutToday`, `cutFromParcel`, `plantingWait` (`app/src/summary/wait.ts:13-21`), `supplyByCrop`, and the harvest form. That part is good.
Note: `packages/rules-core` has its own harvest guard (`harvestGuard.ts`, used by `runRules` at `engine.ts:295`). No file in `app/src` or `supabase/functions` imports `runRules`, `supplyTable`, `weeklySupply`, `harvestForecast` or `sowingGaps` (grep). So that second path cannot disagree on screen today. It would become a second PHI path the day the engine is wired in.

| # | Fact | Site A | Site B | Can they disagree? |
|---|---|---|---|---|
| D1 | «Crates missing for day D» | Board and Σήμερα line: `ordered − cut today` (all destinations) (`tomorrow.ts:57`, `LoadsBoard.tsx:45-47`) | Crop sheet opened **from that board row**: `ordered − store left` (store destination only, all days, minus loads) (`TomorrowSheet.tsx:35-36,49-50`) | **Yes, demonstrated.** (1) 10 crates cut yesterday into the store and 8 ordered for tomorrow: the board says **«missing 8»**, the sheet it opens says **«Καλύπτεται από την αποθήκη»**. (2) 10 cut today, direct dispatch: the board says surplus, the sheet says «unknown». (3) After «Φορτώθηκε 8», the sheet moves to «short 6» and the board does not move. |
| D2 | «Which day is leaving» | Loads line/board: today before 12:00 Athens, tomorrow after (`LoadsBoard.tsx:26-32`) | Store block «Αύριο φεύγουν: N»: always tomorrow (`StoreStock.tsx:45`). The crop sheet defaults to tomorrow unless told otherwise (`TomorrowSheet.tsx:32`). | Before noon, the same Παραγγελίες screen shows «Φεύγουν σήμερα» (top) and «Αύριο φεύγουν: N» (store). They are labelled correctly but use two day rules. |
| D3 | «Crates cut in 7 days» | Per-crop line «κόπηκαν σε 7 ημέρες»: rolling 168 h (`app/src/orders/available.ts:17,33`) | Tile «Κλούβες που κόπηκαν, 7 ημέρες»: 7 Athens calendar days (`today.ts:38-50,66-70`, `OrdersTab.tsx:19`). A third, unused version: `cutCrates` (`today.ts:26`). | **Yes, demonstrated.** A harvest 6 d 19 h ago counts 5 in the crop line while the tile says «unknown». Both are on the same tab. |
| D4 | «Crates cut today» | `cutTodayBySlug` drops harvests of archived plantings (`tomorrow.ts:32`) | `doneRecords` keeps them (`today.ts:97`). `storeStock` keeps them (`store-stock.ts:20`). The unused `todaySummary` parses with `parseDecimal`, not `parseWhole` (`today.ts:20`). | Yes, by reading: archive a planting after a cut, and «Έγιναν σήμερα» and the store count crates that the board's «cut today» does not. |
| D5 | «This customer's orders» | List row «this week N»: own **and** imported ids (`customers.ts:44-55`, `Customers.tsx:44`) | Customer page list: `own:` ids only (`Customers.tsx:90`) | **Yes, demonstrated.** An imported customer (and the Demo season, by the comment at `customers.ts:42-43`) shows «Αυτή την εβδομάδα: 4» in the list and «no orders» on its page. |
| D6 | «Crate store stock» | `storeStock` (used) | `harvestStock` / `outTomorrow` FIFO model with PHI eligibility (`app/src/stock/harvest-stock.ts:22-55`). Used only by `app/tests/unit/cx-harvest-stock.test.ts`. | Not on screen. Dead duplicate with different semantics. |
| D7 | «Supply against demand» | app `supplyByCrop` (counts plantings, `available.ts:14-37`) | rules-core `supplyTable` / `weeklySupply` / `harvestForecast` / `sowingGaps` (731 lines incl. engine; not imported by the app) | Not on screen. Two models, one shown. |
| D8 | Crate sums in general | 20+ sites parse `crates_str` on their own (grep: `summary/{today,target,drill,crop-stats,parcel-yield,year-compare,jobs,crate-label}.ts`, `orders/{available,tomorrow}.ts`, `stock/store-stock.ts`, `share/card.ts`, `ui/{HarvestHistory,TodayDone,HarvestForm,cx/WeeklyReport}.tsx`) | — | Each one decides by itself about deleted rows, archived plantings, the window and the time zone (D3, D4). A harvest correction (L4) would have to be taught to every one of them. |

Also on Σήμερα, one fact is **shown** more than once: a parcel under a running re-entry period appears in the REI line (`Today.tsx:225-229`), in the urgent line (`Today.tsx:230-236`, through `cutFromParcel`) and in the held fold of Κοπή (`Today.tsx:131-137`, through `cutToday`). The spray, harvest and job actions appear twice: the page buttons (`Today.tsx:240-245,251`) and QuickAdd (`Today.tsx:279`). That is item `is-6b-4`, waiting for Bora (`durum.json:10`).

---

## 3. The Σήμερα screen (`app/src/ui/Today.tsx`, 284 lines)

**Data sources on one render**
- 11 full-farm table reads through `useRows` (`Today.tsx:156-161`): parcels, plantings, products, stock_lots, crops, label_uses, jobs, workers, job_plantings, job_spray, job_harvest.
- Weather (`:159`) and the phone-only destinations (`:162`, `TodayDone.tsx:19-22`).
- `Bell` reads jobs, products and workers **again** (`app/src/ui/Bell.tsx:50,63-65`). `TodayDone` reads crops and parcels **again** (`TodayDone.tsx:39`).
- The loads line calls `loadOrders`: 2 settings reads + customers, crops, customer_orders, and possibly the one-time owner-record move (`LoadsBoard.tsx:39`, `store.ts:14-33`). It also runs a 60 s timer (`LoadsBoard.tsx:40`).

That is about 20 IndexedDB reads. Every `useRows` re-runs on **any** `dataVersion` bump, so any save anywhere repeats all of them (`app/src/ui/useRows.ts:11-17`). `Today.tsx` has no `useMemo`, so every state change recomputes everything.

**Block order: fixed, not priority-driven.** The order is a fixed JSX sequence (`Today.tsx:201-283`):
1. AppBar
2. install row
3. saved messages
4. conditions: weather (`:224`), REI (`:225`), urgent (`:230`), register line (`:237`)
5. spray/harvest buttons (`:240`)
6. Κοπή + loads line (`:246`, `:139`)
7. jobs header, overdue, today, upcoming (`:248-264`)
8. «Τι έγινε» (`:265-278`)
9. QuickAdd (`:279`)
10. history (`:281`)

Only the inside of blocks is data-driven: urgent picks «unknown first, then the earliest wait» (`:197`); free cut rows come before held ones (`:120-137`); REI lines sort unknown first (`app/src/summary/rei.ts:27`).

**How hard is a priority order (safety → order gaps → overdue jobs → …)? Medium.**
- Every priority input is already computed in the component, and none of them is a rules-core decision. They are app reads of `harvestGate` / `reiLockParcel`: `rei` (`:199`), `urgent` (`:197`), `ct` (`:195`), `hub.counts.overdue` (`:170`), the register count (`TodayRegister`).
- The exception is the order gap. `missing` lives inside `LoadsLine` (`LoadsBoard.tsx:47`), so `useLoads` must be lifted into `Today`.
- The work is: a pure `todayOrder(facts)` function with a fixed rule «safety blocks are always first» (unit-tested), then render an ordered list of block descriptors.
- What pins today's order:
  - `app/tests/e2e/today-v2.spec.ts:17-18` and `today-conditions.spec.ts:56-57`;
  - the screen-height ratchet keys `today.*` in `app/tests/fixtures/screen-heights.json` (a raised top needs a DECISIONS line, `app/tests/helpers/screen-budget.ts:19-29`);
  - queue item `dv-29` (first-screen contract, `durum.json:1376`).
- The 450-line PR limit (`.github/workflows/ci.yml:185`) makes it two PRs.

**Render and load cost (measured)**
- **First-screen JS is 200.9 KB gzip**: index 91.4, useRows chunk 75.6, store 23.0, Toast 9.6, ds 4.2, harvest 1.4, time 0.5 (vite build in the worktree). The budget is 350 (`scripts/perf-report.mjs:8`).
- **CSS is 26.5 KB gzip** against a 30 KB budget. MapLibre (302 KB gzip) is lazy.
- **Compute per Σήμερα render** (Node, this machine, the pure functions Today calls):
  - **8.6–12.8 ms** on the full Demo season (7 parcels, 12 plantings, 10 sprays, 14 harvests, 16 jobs).
  - **47–55 ms** with sprays, links, jobs and harvests ×6 (about one season of real records). That grows faster than the data.
  - Of the 47 ms, **`fillInSplit` takes 30.7 ms (65 %)**. It rebuilds the whole machine-readable register and does `lines.filter` per spray, which is quadratic (`app/src/export/fillin.ts:17-24`), only to print one count line (`app/src/ui/TodayRegister.tsx:8`).
  - The rest: `cutToday` 2.5 ms, `cutFromParcel` 1.9 ms, `reiToday` 1.5 ms, `supplyByCrop` 0.9 ms.
  - Phone timings: **not measured** (unknown).

---

## 3b. Development process evidence (numbers only)

The window is 2026-11-17 → 2026-12-01. That is the whole history: PR #1 was created 2026-11-17 10:18 UTC.

**Volume**
- **874 first-parent commits on main, 870 of them with a PR number.**
- REST `pulls?state=closed`: **909 closed PRs, 873 merged, 36 closed unmerged.**
- **+128,304 / −17,156 lines** on main.

**Lines by path**

| Path | Lines (+ and −) | Note |
|---|---:|---|
| tests | 41,656 | |
| app/package code | 39,364 | |
| docs and records | 28,603 | |
| infra | 21,919 | of which `package-lock.json` 17,833 |
| i18n | 6,719 | |
| SQL | 3,944 | |
| CSS / design system | 3,255 | |

**Work by type.** Heuristic: title keywords plus the paths touched. Reproducible in `pe/dev/classify.py`.

| Type | PRs | Share | Lines |
|---|---:|---:|---:|
| feature | 314 | 36 % | 75,351 |
| docs/records | 298 | 34 % | 27,400 |
| design | 111 | 13 % | 14,265 |
| fix | 76 | 9 % | 9,445 |
| tests/infra | 53 | 6 % | 13,835 |
| SQL | 22 | 3 % | 5,164 |

«Record:» PRs alone (manager-run logs) number 144.

**The trend between weeks**

| Week | PRs | Features | Fixes | Docs/records | Lines |
|---|---:|---:|---:|---:|---:|
| W1 (11-17…11-23) | 485 | 237 | 24 | 98 | 103,662 |
| W2 (11-24…12-01) | 389 | 77 | 52 | **200 (51 %)** | 41,798 |

**Regressions caused by earlier PRs.** There are 48 bug items (`hata-*`): 39 done, 9 open. 41 code PRs on main name a `hata-N`.
- Items that name an earlier PR as the cause:
  - `hata-1` «#722 sonrası»;
  - `hata-4` (line added by #733 covered);
  - `hata-24b` «hata-24 (#805) sonrası»;
  - `hata-39` (persists after #893);
  - `hata-43` «#898 ile uzayan … satırı».
- Plus `#333` «REPAIR: restore what the #258 squash merge silently reverted», and `#558` (a dependency bump made main red).
- **8 items are the same class of bug: a floating or sticky element covering content** (hata-2, 4, 24b, 31, 32, 33, 39, 43). Four of them concern the Σήμερα «+».

**Churn on Σήμερα**
- `Today.tsx` was changed by **72 PRs**: 1,174 lines churned in a 284-line file.
- `screen-heights.json` was changed by 21 PRs. `HarvestForm.tsx` by 22.

**Flaky-test churn**
- **17 PRs** only stabilise races or flaky tests (368 lines): #113, #219, #228, #243, #249, #342, #463, #466, #468, #499, #515, #594, #636, #874, #899, #900, #907.
- 9 queue items are flake hunts: hata-3, 29, 36, 39, 42, 45; q-2 (blocked); q-2b (Bora); plus hata-48.
- 8 PR titles record «main red».

**Queue** (`takimlar/aloni-gelistirme/durum.json`)
- `sirada` holds 191 entries, of which 91 are `tamam` and 11 `birlesti-dv`.
- **89 are open**: 67 sirada, 11 bora-bekliyor, 8 ertelendi, 2 calisiyor, 1 engelli.
- Open items by tag: Özellik 23, Tasarım 18, P2 9, Hata 9, P3 8, Bora kararı 7, Detay 4, SQL 4, P1 3, Dil 1, none 3.
- Open items by prefix: ev 20, ar 19, dv 18, tp 15, hata 9, dt 4, q 3, dl 1.
- The `tur` field says `ozellik` for 188 of 191, so it does not separate the types.
- `biten` holds 35 items. `bekleyen_kararlar` holds **78** open questions.

---

## 4. Cost estimates

S ≈ 1 PR (<450 lines), M ≈ 2–3 PRs, L ≈ 4+ PRs or new SQL with the full review and apply cycle. «SQL» means a new, higher-numbered file that Bora applies himself; 0001–0042 are never edited.

### 4.1 Missing links

| Link | Cost | Files | SQL? | Risk: safety / RLS / append-only / offline | Tests |
|---|---|---|---|---|---|
| **L1** Load/delivery synced | **M** | `stock/store-out.ts`, `ui/TomorrowSheet.tsx`, `orders/store.ts` (keep `customer_orders` row ids and status; `addCustomerOrder` currently folds rows into sums, `customers.ts:18-37`), `owner-records/records.ts` (status builder) | **No** for own orders: 0037 already has the owner update policy and `'sent'` in the check. **Yes (new table)** if Κλούβες imports must sync too. | Safety: none. RLS: owner-only update exists, worker gets nothing. Append-only: not a regulated record; the audit trigger keeps history. Offline: the update op is queued; two phones mean last write wins. | unit: status builder; e2e: tap → reload → still «sent», store/board move; SQL: worker cannot update status (red test with real roles) |
| **L2** Load → sale prefill and customer statement | **S–M** (ev-49 part 2, ar-5a/5b already queued) | `ui/Money.tsx` (the form already takes `from`, `:146-150`), `ui/TomorrowSheet.tsx`, `money/ledger.ts` (optional `order_ref`), new `money/statement.ts` | No while Ταμείο is phone-only | It must stay a suggestion that the owner saves, never an automatic sale. Append-only is kept (new entry). | unit: buildEntry with ref, statement sums in cents; e2e: tap budget |
| **L3a** One gap formula (D1) | **M**, needs a Bora decision: store-based or cut-today-based | `orders/tomorrow.ts`, `stock/store-stock.ts`, `ui/LoadsBoard.tsx`, `ui/TomorrowSheet.tsx`, `ui/StoreStock.tsx` | No | QA P0-2 must hold: held/unknown plantings never count as supply (keep `free/held/unknown`) | the D1 cases from §2 become red tests that must show one number on both screens |
| **L3b** Stored harvest↔order link | **L** | new owner-only allocation table + phone builder + `sync_table`/`pull`/`bump_sync_generation` re-issue (pattern of `0037`/`0042`) + `supabase/tests/phone-columns.json` | **Yes** | `job_harvest` is append-only, so the link cannot be added to it later; it needs a separate table. Workers record harvests but cannot read `customer_orders` (owner-only), so the owner writes the link. Opening orders to workers is a privacy change. Offline: allocation and harvest must go in one group (`OutboxRow.group_id`, `schema.ts:13-14`). | SQL red tests with real owner and worker roles; independent review; unit; e2e |
| **L4** Harvest correction (+ owner destination required) | **L** (destination alone: **S**) | SQL: `job_harvest.amends_id` + reason + checks (as `job_spray` 0011/0023); phone: one `effectiveHarvests()` used at all 20+ sum sites (D8); correction UI in `ui/HarvestHistory.tsx`; `ui/HarvestForm.tsx:86` | **Yes** (destination part: no) | Append-only is kept (amending row). The PHI trigger checks only «now» for an owner's past-dated row (`0032_planting_gate.sql:44`), so owner corrections are not blocked. A worker's correction would be gated at now(), so make corrections owner-only. | SQL red test (owner may, worker may not, amend of amend refused); unit per sum site; e2e |
| **L5** Harvest jobs for workers, `job_id` on harvest | **M** (target as text) / **L** with a numeric target (ar-1d SQL) | `spray/plan.ts`, `ui/JobForm.tsx`, `ui/WorkerApp.tsx`, `spray/harvest.ts` (`job_id`), `summary/jobs.ts:66` (use `job_id`, stop guessing) | No for `kind:'harvest'` (allowed in `0003:30`; the spray-only constraint is in `0038:20`); **yes** for a numeric target column | The harvest gate still decides at save (phone `harvest.ts:74-83`, server `0032:38-49`). A harvest job must never open a held planting. RLS: the worker already sees own jobs and inserts own harvests (`0004:77-78`). | e2e worker: job → harvest prefilled → job done; held planting gives no cut |
| **L6** Κλούβες import synced, `done` kept | **L** | new SQL table (per day × client × product, not `orders_weekly`, which has no day or client) + `orders/klouves.ts`, `orders/store.ts` | **Yes** | Customer names are personal data: owner-only RLS like 0037. Remove the double-count risk (own + import). | SQL red tests; unit for parse incl. `done`; e2e two-phone (Demo) |
| **L7** Edit/cancel an own order | **S** | `ui/Customers.tsx`, `owner-records/records.ts` | No (update policy exists) | Normal owner update, audited | unit; e2e: cancel → board/list drop it |

### 4.2 Generic changes

| Change | Cost | Files | SQL? | Risk | Tests |
|---|---|---|---|---|---|
| **(a)** Priority-ordered Σήμερα | **M** (2 PRs) | `ui/Today.tsx` (render from an ordered list; lift `useLoads` from `ui/LoadsBoard.tsx`), new `summary/today-order.ts` | No | Safety: the rule «REI / unknown wait / held block always first» is fixed in code and unit-tested, never moved by data. No rules-core change. RLS, append-only, offline: none. | unit `todayOrder`; update `today-v2.spec.ts:17-18`, `today-conditions.spec.ts:56-57`, `screen-heights.json` `today.*` (+ DECISIONS lines where a top rises); e2e with 3 fixtures (REI running; order gap only; overdue only) |
| **(b)** Merge duplicated blocks and logic | **M** | D1–D5 sites (§2); delete `stock/harvest-stock.ts`, `summary/today.ts` `todaySummary`/`cutCrates`; decide `is-6b-4` (QuickAdd vs page buttons) | No | QA P0-2 kept; no record changes | the 5 disagreement tests as permanent red→green tests |
| **(c)** One-tap primary action (cut row → harvest form prefilled) | **S** (= dv-24) | `ui/Today.tsx:97-115,147,185`, `ui/HarvestForm.tsx:32-38` (`initialPlanting` prop) | No | The gate is re-checked at save (`harvest.ts:74-83`) and on the server (`0032`). Show no button on held, unknown or planned rows. | e2e: free row → saved in ≤ 4 taps; held row has no button |
| **(d)** Link harvest to orders | **M** computed (L3a) / **L** stored (L3b) | see L3 | L3b yes | see L3 | see L3 |
| **(e)** Dispatch/delivered confirmation | **M** | see L1 | no / yes for imports | see L1 | see L1 |
| **(f)** E2E tap-count budgets (ratchet) | **M** | new `app/tests/fixtures/tap-budgets.json`, `app/tests/helpers/tap-budget.ts` (copy the ratchet of `screen-budget.ts:8-30`), `app/tests/unit/tap-budget.test.ts`, `app/tests/e2e/tap-budgets.spec.ts` with a counting `tap()` helper | No | none; about 1–2 min more in WebKit CI | Scenarios, with today's counts read from the code: (1) record a harvest from Σήμερα: **5 taps + crate entry** (`Today.tsx:243` → chip → cut-by → destination → save); (2) mark a day's loads: **1 + 2 per crop + 1 per client line**; (3) record the sale for a delivered order line: **8 taps + 1–2 typed fields** (Άλλα → Ταμείο → Έσοδο → Πώληση → crop → customer → crates → Χρήση → save); (4) plan a spray job; (5) worker «Έγινε»; (6) new order for a regular customer. |

**Headline.** The cheapest gains for less daily work are:
- **(c)** cut → harvest prefilled: S, no SQL;
- **L1/e** «Φορτώθηκε» writes `customer_orders.status='sent'`: M, no SQL for own orders;
- **L2** sale prefilled from the load: S–M, no SQL;
- **D1** one gap formula: M, needs Bora's choice;
- **(f)** tap budgets to hold the gains: M.

Stored harvest↔order links, harvest corrections and a synced Κλούβες import are L and need SQL that Bora applies.

---

## 5. Tech debt that costs the farmer time (evidence only)

1. **The same fact is typed up to three times.** One order line (customer × crop × crates) is typed in the order form (`Customers.tsx:118-126`), confirmed again with «Φορτώθηκε» (`TomorrowSheet.tsx:47`), and typed again as a sale (`Money.tsx` form, about 8 taps). Κλούβες «έτοιμο» marks are dropped at import (`klouves.ts:47-64`).
2. **Numbers that contradict each other.** D1, D3 and D5 were demonstrated: a row says «missing 8» and the sheet it opens says «covered». The farmer has to check by hand.
3. **Chain data that never leaves the phone.**
   - Settings keys: `klouves_orders`, `store_out`, `money`, `recurring`, `cuts`, `field_work`, `harvest_dest` (`store.ts:10-12`, `store-out.ts:4-5`, `ledger.ts:7`, `app/src/recurring/recurring.ts:5`).
   - A second phone or a lost phone shows different loads, store and money. A manual backup file covers it (`app/src/repo/backup.ts:29`), but nothing syncs.
4. **Owner harvests can be saved without a destination** (`HarvestForm.tsx:86`). They land in «άγνωστο», so the store and the crop sheet under-count. **A mistyped harvest cannot be corrected** (no amends on `job_harvest`).
5. **The Σήμερα compute grows faster than the data.** The register count rebuilds the whole register on every render (`fillin.ts:17-24`, 65 % of compute at ×6 data). There are 11 + 9 IndexedDB reads that all repeat on any save (`useRows.ts:11-17`). There is no memoisation.
6. **The floating «+» does layout work on every scroll event.** `getBoundingClientRect` and a text-node `Range.getClientRects` walk over all `[data-fab-yield]` elements, synchronously in the scroll handler (`app/src/ui/QuickAdd.tsx:40-51`). This is a jank risk on older iPhones (not measured). The same component class produced 8 overlay bug items. It also duplicates three page buttons (`is-6b-4`).
7. **Churn and process overhead.**
   - Σήμερα changed in 72 PRs in 14 days.
   - 17 flake PRs.
   - In week 2, 51 % of PRs were docs/records, features fell from 237 to 77, and fixes rose from 24 to 52.
   - 78 open questions for Bora in `bekleyen_kararlar`.
8. **Dead schema and code that tests still carry.**
   - the `orders_weekly` table and Dexie store;
   - `stock/harvest-stock.ts`;
   - `todaySummary` / `cutCrates`;
   - the rules-core supply/forecast/engine modules (not wired into any screen or server function).

   They cost CI and review time without giving the farmer anything, and they invite a third and fourth definition of the same number.

CSS is at 26.5 of 30 KB gzip and JS at 201 of 350 KB, so bundle size is not today's bottleneck.