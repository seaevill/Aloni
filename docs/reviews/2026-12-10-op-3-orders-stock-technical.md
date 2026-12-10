# op-3: order, stock, harvest and dispatch: map, invariants, formula proposal (technical annex)

*10 Dec 2026 · item op-3 (record PR #1264) · base `origin/main` 3c90e1ac · analysis only: no app behaviour, SQL, DECISIONS.md, durum.json or defter is touched. The Turkish summary for Bora is `docs/urun/2026-12-10-op-3-siparis-stok.md`.*

Labels: **EVIDENCE** = reproduced here by a test or read in code with file:line. **ESTIMATE** = reasoned, not reproduced. **UNKNOWN** = cannot be known from the repo (needs Bora or his phone/server). All data in the probes is fictional. No production access of any kind was used.

## 1. Map: every number that counts crates

Day rule used by the board: before 12:00 Athens the board is TODAY, from 12:00 it is TOMORROW (`ui/LoadsBoard.tsx:39`, `loadsDay`); the Σήμερα/Αύριο buttons override it. Order sources: settings key `klouves_orders:<farm>` (+ `klouves_cropmap:<farm>`) on the phone, and, only when the owner confirmed migration >= 0037, `customer_orders` rows read back through `loadOrders` (`orders/store.ts:14`). Harvest source: `job_harvest` (append-only, `crates_str` whole crates). Destination (store / direct): row column `destination` (SQL 0036) or, until confirmed, phone settings `harvest_dest:<farm>` (`stock/destination.ts`). «Φορτώθηκε» records: phone settings `store_out:<farm>` only (`stock/store-out.ts`): no server table exists.

| # | Screen · number as shown | Function (file:line) | Tables / stores | Unit and notes |
|---|---|---|---|---|
| 1 | Σήμερα, Κοπή block: «Για αύριο/σήμερα παραγγέλθηκαν: Άνηθος 1½ · …» | `LoadsLine` `ui/LoadsBoard.tsx:101` ← `useLoads` `:70` ← `tomorrowBoard` `orders/tomorrow.ts:39` | orders file (+ `customer_orders` in server mode), crop map | crates ordered for the day, per crop, ALL clients summed; unmapped products only counted as a number of products (`:41,46`) |
| 2 | Σήμερα «Κοπή σήμερα» count | `cutToday` `summary/cutlist.ts:28` (shown `ui/Today.tsx:135`) ← `harvestGate` `spray/harvest.ts:35` | plantings, job_plantings, job_spray, label_uses | PLANTINGS ready to cut, not crates |
| 3 | Παραγγελίες board card: «Παραγγέλθηκαν {o} · στην αποθήκη: {s} · σήμερα κόπηκαν {c}» | `loadFacts` `orders/gap.ts:29` → `cropFacts` `:19`; drawn `ui/LoadsBoard.tsx:155`, `ui/LoadFacts.tsx` | `tomorrowBoard.ordered`; `storeStock` `stock/store-stock.ts:18` (+`outBySlug` `stock/store-out.ts:24`); `cutTodayBySlug` `orders/tomorrow.ts:27` | `inStore` = store − loaded, `undefined` («άγνωστο») when no store record (`gap.ts:20`) |
| 4 | same card, small line «Έτοιμες φυτεύσεις · σε αναμονή (δεν μετρούν) · άγνωστες (δεν μετρούν)» | `supplyByCrop` `orders/available.ts:16` | plantings, links, sprays, labels (+harvests for cut7) | PLANTINGS; held/unknown never counted free; unreadable table → «άγνωστο» (hata-129) |
| 5 | Banners «Δεν κόβονται: …», «Φορτώσεις σήμερα που δεν έχουν σημειωθεί: n» | `noCutSlugs` `gap.ts:36`; `unmarkedLoads` `gap.ts:39`, called only `isToday` (`LoadsBoard.tsx:84`) | supply + `store_out` | n = client×crop loads of today without a «Φορτώθηκε» |
| 6 | Crop sheet (tap a card): customers + crates, «Στην αποθήκη: n», «Φορτώθηκε» / «Φορτώθηκε · αναίρεση», copy text | `ui/TomorrowSheet.tsx:35-40`; `dispatchDay` `orders/dispatch.ts:35`; `markLoaded` `stock/store-out.ts:14`; `dispatchText` `dispatch.ts:55` | orders, harvests, `store_out` | one button per CLIENT id (so a twin client has two buttons) |
| 7 | Παραγγελίες → «Αποστολή ανά πελάτη»: per-client cards, «από Κλούβες», «σε αναμονή» | `ui/Orders.tsx:64,67`; twin mark `dispatch.ts:48` | orders; supply | quarters exact; `oneRowPerCrop` `dispatch.ts:25` merges lines of ONE client id only |
| 8 | Αποθήκη: «Συγκομιδή στην αποθήκη» rows: «{n} κλούβες · φορτώθηκαν {out}» / «άγνωστο – οι φορτώσεις … ξεπερνούν την αποθήκη» | `storeStock` via `ui/StoreStock.tsx:26,33` | job_harvest, plantings, crops, destination, `store_out` | `left = store − out` (`store-stock.ts:37`), negative shown as «άγνωστο – …» |
| 9 | Αποθήκη sheet: Αποθήκη / Απευθείας φόρτωση / «άγνωστο – παλιά καταγραφή» / unreadable | `ui/StoreStock.tsx:60` | same | the only place the unknown-destination and unreadable crates are said |
| 10 | Αποθήκη line «Αύριο φεύγουν: n» | `ui/StoreStock.tsx:43-44` (sum of `tomorrowBoard.ordered`) | orders | a TOTAL across crops, mapped products only |
| 11 | Παραγγελίες tile «Κλούβες που κόπηκαν, 7 ημέρες» | `cratesLogged` `summary/today.ts:67` (`ui/OrdersTab.tsx:19`) | job_harvest only | no planting or deleted filter |
| 12 | Παραγγελίες crop cards «Αυτή την εβδομάδα: a κλούβες · προηγούμενη: b» and the 4-week grid | `cratesByCrop` `orders/klouves.ts:101`, `weekUpTo` `:85` (`ui/Orders.tsx:58-60,69`) | `orders.weeks` | quarters; week sums kept separately from `days` |
| 13 | same cards «Έτοιμες για κοπή: n φυτεύσεις · κόπηκαν σε 7 ημέρες: c κλούβες» | `supplyByCrop.free` / `.cut7` (`ui/Orders.tsx:132`) | plantings.., job_harvest | n = plantings, c = crates; third 7-day number |
| 14 | Πελάτες list «Αυτή την εβδομάδα: n» + customer page lines | `weekCratesByClient` `orders/customers.ts:67`, `customerWeek` `:53` (`ui/Customers.tsx:46-49`), `ordersOfCustomer` `:16` | orders | sums client ids `own:<id>` AND `<id>` |
| 15 | Order entry (Νέα παραγγελία) | phone-only: `addCustomerOrder` `customers.ts:27` (`ui/Customers.tsx:134-136`); server: `buildCustomerOrder` `owner-records/records.ts:20` | order file / `customer_orders` | whole crates only; phone-only path ADDS to the screen's copy |
| 16 | Κλούβες import | `parseBackup` `orders/klouves.ts:33`, `importOrders` `orders/store.ts:69`, `keepOwnLines` `customers.ts:111` | backup JSON | reads only `orders` per day; ignores Κλούβες' own `done` («prepared») and `pos` (`reference/klouves/index.html:210,439`); quarters only |
| 17 | Crop list / crop page / season target / parcel yield / share card / weekly report / history: «κλούβες 7 ημέρες», pace, target % | `recentPace` `summary/crop-stats.ts:61` (`ui/Crops.tsx:59`, 21 days `ui/CropPace.tsx:29`), `seasonProgress` `summary/target.ts:21`, `summary/parcel-yield.ts:35`, `ui/ShareCard.tsx:26`, `ui/cx/WeeklyReport.tsx:63`, `ui/HarvestHistory.tsx:27` | job_harvest (+planting, crop) | each has its own row filter (see A7/A9) |
| 18 | Σήμερα done line «κλούβες → store/direct» | `ui/TodayDone.tsx:63` (`summary/today.ts` `DoneRecord`) | job_harvest + destination | per record |
| 19 | Worker screen | no crate totals; `HarvestForm` saves row + destination in one transaction (`ui/HarvestForm.tsx:109-117`), shows the line of the crates just typed; pending flag `ui/WorkerApp.tsx:100` | job_harvest | workers never see orders, stock or prices |
| 20 | Ταμείο | `crates?` on a sale (`money/ledger.ts:22,67-73`) | money ledger | typed by hand, whole crates, NOT linked to orders, loads or harvest |

`stock/harvest-stock.ts` (`harvestStock`, `outTomorrow`) is called only from `tests/unit/cx-harvest-stock.test.ts`, by no screen (grep over `app/src`): a ledger-style stock function exists but no screen uses it. `summary/today.ts:todaySummary` is likewise called only from tests (it uses `parseDecimal`, i.e. would accept half crates, and sums unreadable values as 0).

## 2. Invariants, results

| ID | Invariant | Verdict | One-line evidence |
|---|---|---|---|
| A1 | one order present in Κλούβες AND typed in Aloni counts once | **VIOLATED (reachable)** | real shape, two DIFFERENT client ids (Κλούβες `k9x2` = `Math.random().toString(36)`, `reference/klouves/index.html:202`; Aloni `own:<randomUUID>`, `ui/Customers.tsx`; no UI links the two): board `{ spinach: 16 }`, both cards `twin false` so NO «από Κλούβες» mark (hata-86 fires only for identical ids, DECISIONS line 448), Πελάτες customer row `{"kind":"crates","n":8}` plus a separate imported client of 8 (not 16). Bora decision K2 open. My first fixture (`c1` + `own:c1`) cannot occur on a real phone; only the Demo (`own:season-A`) and unit tests produce equal ids |
| A2 | one load is debited once | **VIOLATED (reachable)** | buttons are per client id, so the two cards of the same person each get one: `outBySlug` 16 for one 8-crate load |
| A3 | crates cut for direct dispatch never lower the store | **VIOLATED (reachable)** | store 5, direct 10, load 10 confirmed: `left = -5`: the Αποθήκη row says «άγνωστο – οι φορτώσεις … ξεπερνούν την αποθήκη», the board fact (`inStore = line.left`, `gap.ts:20`) prints the negative number |
| A4 | two «Φορτώθηκε» taps are both kept | **VIOLATED (very rare)** | `markLoaded` read-modify-write is not in a transaction; the overlap needs two taps within milliseconds (two fingers), sequential calls keep both. `Promise.all` of two: only `c2` survives |
| A5 | cancelled order stops debiting the store | **VIOLATED (reachable)** | after `cancelLocalOrder` the load record still debits 8 (nothing links order and load) |
| A6 | the same typed order retried is one order | **NOT COUNTED here** | the probe only calls the pure `addCustomerOrder` twice (24), which is by design additive. The real evidence is PR #1085's Playwright test with an injected read-back failure (open, not merged); not re-run here |
| A7 | a harvest is counted by «cut today» and the store alike | **VIOLATED (reachable if a planting with harvests is removed: ESTIMATE)** | planting later removed: `cutTodayBySlug` 0, `storeStock.store` 7 |
| A8 | half crates | **HOLDS / NOT MODELLED** | orders keep quarters exactly (4.75); harvest and store are whole-crate only, `buildHarvest('4,5')` refused: a half crate cannot be cut or stored |
| A9 | the 7-day cut numbers agree | **VIOLATED (reachable with a removed planting)** | planting removed, with a second LIVE spinach planting (else the crop card does not exist): tile 7, crop card «κόπηκαν σε 7 ημέρες: 0», crop list `undefined` (`Crops.tsx:58` shows no number, never a zero) (three filters, rows 11, 13, 17) |
| B1 | a table that could not be read is unknown | **HOLDS** | `supplyByCrop(..., unreadable)` → `free 0, unreadable true` (hata-129/130, 7 existing test files, 52 tests green) |
| B2 | harvest with unreadable time is not dropped | **in code, not reachable in practice** | `job_harvest.harvested_at` is `timestamptz not null` (migration 0007) and `buildHarvest` refuses it (`spray/harvest.ts:77`): only a damaged local or imported row gets there.  `storeStock` returns no line at all; `cutTodayBySlug` omits it; only the 7-day card says «noTime» (hata-81) |
| B3 | unreadable crate number | **in code, not reachable in practice** | `crates_str` is `integer not null check (>0)` (0007) and the form refuses it.  store line counts `unreadable: 1`; `cutTodayBySlug` omits it (board «σήμερα κόπηκαν 0», no flag) |
| B4 | unmapped orders are not dropped from a number | **VIOLATED (reachable)** | Αποθήκη «Αύριο φεύγουν» shows 5 while 10 crates of an unlinked product exist (`unmapped` = 1 product, never crates) |
| B5 | board «στην αποθήκη» says when crates have no destination | **VIOLATED (reachable, ESTIMATE for the worker case)** | 6 store + 30 unknown: board shows 6, `CropFacts` has no field for the 30 (only the sheets say it) |
| B6 | server order with unresolvable CROP row is not dropped | **VIOLATED (transient)** | the missing row is the crop row (not a planting); the server FK prevents it there, so it only happens on a phone until the crop row has synced. | `loadOrders` `continue`s (`orders/store.ts:26`): 9 crates vanish, `unmapped` stays 0 |
| B7 | the one-time move to the server loses nothing | **VIOLATED (transient)** | no crop row on the phone yet: the order is in neither `customer_orders` nor the local file afterwards (`owner-records/migrate.ts:39-48`) |
| C1 | PHI-held / unknown planting never counted as supply | **HOLDS** | sprayed, no signed label → `free 0, held+unknown 1`, `noCut true`; plus existing gap, supply-unreadable, store-stock tests |
| C2 | stock promised to another client is not shown as available | **NOT MODELLED** (not shown as «available» either) | no «available» number exists (hata-67); 20 ordered by two clients vs 12 in store: `CropFacts` keys are only slug, ordered, inStore, cutToday, noCut |
| C3 | a dispatched load leaves the stock | **NOT MODELLED for past days** | only a manual «Φορτώθηκε» tap debits; the missing-tap count is computed for today only (`LoadsBoard.tsx:84`); yesterday's untapped loads stay in the store forever |
| C4 | old or discarded crates are not shown as sellable | **NOT MODELLED** | 20-day-old crates still give `inStore 12`; the only signal is an age chip in Αποθήκη (`ui/StoreStock.tsx:31`, tone switches at a hard-coded 3 days, display only, no source in RULES.md) ; no discard/waste record exists (grep `waste|discard|spoil` over `app/src` finds only the [SET] forecast parameter in `content/agronomist-sheet.ts:29` and the unrelated `discardPhoneOnly`) |

**Counts (11 violations counted; A6 is another PR's evidence, B2/B3 are not reachable).** Reachable in normal use (8): A1, A2, A3, A5, A7, A9, B4, B5. Rare or transient (3): A4 (two fingers), B6 and B7 (crop row not yet synced on the phone). In code but not reachable by the normal flow (2, not counted among the 11): B2, B3 (the form and the server columns refuse such rows). So the reachable evidence of unknowns silently becoming 0 is B4 (unlinked product), B5 (crates without destination) and B6/B7 (transient); an undated or unreadable harvest only arises from a damaged local or imported row.

Board day: after 12:00 Athens the board defaults to TOMORROW, so today's loads need the «Σήμερα» button, and the unmarked-load count is computed only when `isToday` (`ui/LoadsBoard.tsx:84`).

Not testable here (UNKNOWN): whether the owner's phone has confirmed migrations 0036/0037 (readiness card lives on his phone); whether a worker's harvest destination reaches the owner's phone in the phone-only mode (worker's choice sits in the WORKER phone's settings, `stock/destination.ts`, so on the owner's phone such a harvest has no destination = «άγνωστο» and is never added to the store: ESTIMATE, follows from the code, not run on two devices).

## 3. The probe (kept OUT of the PR; run on the unmodified tree)

Command: `cd app && npx vitest run tests/unit/op3-invariants.scratch.test.ts --config vite.config.ts` → `Tests 13 failed | 10 passed (23)` (11 counted violations + B2, which is code-only, + A6, which is not counted). Each test asserts the invariant, so FAIL = violation. Existing related suites: `supply-unreadable gap store-stock tomorrow store-out order-import-keeps-own orders` → `Test Files 7 passed, Tests 52 passed`.

```
× A1  expected 16 to be 8   (real shape k9x2 + own:<uuid>)   × A6  expected 24 to be 12 (not counted)
× A2  expected 16 to be 8                       × A7  expected +0 to be 7
× A3  expected -5 to be 5                       × A9  expected [ 7, +0, undefined ] to deeply equal [ 7, 7, 7 ]
× A4  expected [ '2026-12-11|c2|spinach' ] to deeply equal [ …c1…, …c2… ]
× A5  expected 8 to be +0
× B2  expected undefined to be defined
× B4  expected { shownTotal: 5, unmappedProducts: 1 } to deeply equal { shownTotal: 15, unmappedProducts: 0 }
× B5  expected [ 'slug', 'ordered', 'inStore', 'cutToday', 'noCut' ] to include 'unknownDestination'
× B6  expected { ordered: 5, unmapped: +0 } to deeply equal { ordered: 5, unmapped: 1 }
× B7  expected 0 to be greater than 0
✓ A1c (DEMO: no «από Κλούβες» mark, twin false on both cards) A8 B1 B2b B3 B3b C1 C2 C3 C4      (A1c, B2b and B3b are demos: they pass because the fact is ABSENT)
```

```ts
import 'fake-indexeddb/auto';
import { describe, expect, it } from 'vitest';
import type { Row } from '../../src/db/schema';
import { cropFacts, unmarkedLoads } from '../../src/orders/gap';
import { supplyByCrop } from '../../src/orders/available';
import { addCustomerOrder, cancelLocalOrder } from '../../src/orders/customers';
import { dispatchDay } from '../../src/orders/dispatch';
import { loadOrders } from '../../src/orders/store';
import { cutTodayBySlug, tomorrowBoard } from '../../src/orders/tomorrow';
import { moveLocalOwnerRecords } from '../../src/owner-records/migrate';
import { putLocal } from '../../src/repo';
import { READINESS_KEY } from '../../src/settings/readiness';
import { cratesLogged } from '../../src/summary/today';
import { recentPace } from '../../src/summary/crop-stats';
import { buildHarvest } from '../../src/spray/harvest';
import { loadOuts, markLoaded, outBySlug, outKey } from '../../src/stock/store-out';
import { storeStock } from '../../src/stock/store-stock';
import { mapKey, ordersKey } from '../../src/orders/store';
import { TEST_FARM_ID as F, newDb } from '../helpers/factories';
import type { KlouvesOrders } from '../../src/orders/klouves';
// op-3 THROWAWAY probes (not part of any PR). Each test states the invariant the way Bora asked for it and FAILS when the code breaks it. Fictional data only.
const D = '2026-12-11';           // «tomorrow» in the examples
const TODAY = '2026-12-10';
const crops: Row[] = [{ id: 'c-sp', farm_id: F, slug: 'spinach' }, { id: 'c-ro', farm_id: F, slug: 'rocket' }];
const plantings: Row[] = [{ id: 'p-sp', farm_id: F, crop_id: 'c-sp', status: 'growing' }, { id: 'p-ro', farm_id: F, crop_id: 'c-ro', status: 'growing' }];
const h = (id: string, planting_id: string, at: string, crates_str: string, destination?: string): Row => ({ id, farm_id: F, planting_id, harvested_at: at, crates_str, ...(destination ? { destination } : {}) });
const orders = (days: NonNullable<KlouvesOrders['days']>): KlouvesOrders => ({ products: [{ id: 'sp', name: 'Σπανάκι' }, { id: 'own-crop:spinach', name: 'Σπανάκι' }], weeks: {}, skipped: 0, days, clients: [{ id: 'c1', name: 'Μαρία' }, { id: 'own:c1', name: 'Μαρία' }] });
const MAP = { sp: 'spinach', 'own-crop:spinach': 'spinach' };
describe('(a) the same crate is never counted twice', () => {
  const U = '3f1c2a9e-1111-4222-8333-444455556666';   // real shape: Κλούβες id = Math.random().toString(36), Aloni id = randomUUID(); nothing links them
  const twin = orders({ [D]: { k9x2: { sp: 8 }, [`own:${U}`]: { 'own-crop:spinach': 8 } } });
  it('A1 one 8-crate order present in Κλούβες (k9x2) AND typed in Aloni (own:<uuid>): the board counts 8', () => {
    expect(tomorrowBoard(twin, MAP, D).ordered.spinach).toBe(8);
  });
  it('A1c DEMO (passes = no mark): with two different client ids the hata-86 «από Κλούβες» mark is NOT set on either card', () => {
    expect(dispatchDay(twin, MAP, D).map((c) => [c.clientId, c.twin])).toEqual([['k9x2', false], [`own:${U}`, false]]);
  });
  it('A2 the load of that one order is confirmed twice (one «Φορτώθηκε» key per client id): the store loses 8, not 16', () => {
    const outs = Object.fromEntries(dispatchDay(twin, MAP, D).map((c) => [outKey(D, c.clientId, 'spinach'), { day: D, client: c.clientId, slug: 'spinach', crates: 8, at: 'x' }]));
    expect(outBySlug(outs).spinach).toBe(8);
  });
  it('A3 crates cut for DIRECT dispatch (10) never were in the store; confirming their load must not lower the store (5)', () => {
    const hv = [h('1', 'p-sp', `${TODAY}T05:00:00Z`, '5', 'store'), h('2', 'p-sp', `${TODAY}T05:30:00Z`, '10', 'dispatch')];
    const line = storeStock(TODAY, hv, plantings, crops, {}, { spinach: 10 }).find((l) => l.slug === 'spinach')!;
    expect(line.left).toBe(5);
  });
  it('A4 two «Φορτώθηκε» taps for two customers in quick succession are both kept', async () => {
    const db = await newDb();
    await Promise.all([markLoaded(db, F, { day: D, client: 'c1', slug: 'spinach', crates: 4, at: 'a' }), markLoaded(db, F, { day: D, client: 'c2', slug: 'spinach', crates: 6, at: 'b' })]);
    expect(Object.keys(await loadOuts(db, F)).sort()).toEqual([outKey(D, 'c1', 'spinach'), outKey(D, 'c2', 'spinach')].sort());
  });
  it('A5 an order that is cancelled after «Φορτώθηκε» no longer takes crates off the store', () => {
    const o = addCustomerOrder({ products: [], weeks: {}, skipped: 0, days: {}, clients: [] }, {}, { customerId: 'c1', customerName: 'Μαρία', slug: 'spinach', cropName: 'Σπανάκι', day: D, crates: '8' });
    if (!o.ok) throw new Error('setup');
    const outs = { [outKey(D, 'own:c1', 'spinach')]: { day: D, client: 'own:c1', slug: 'spinach', crates: 8, at: 'x' } };
    const cancelled = cancelLocalOrder(o.orders, { d: D, client: 'own:c1', product: 'own-crop:spinach' });
    if (!cancelled.ok) throw new Error('setup2');
    expect(tomorrowBoard(cancelled.orders, o.map, D).hasOrders).toBe(false);   // the order is gone ...
    expect(outBySlug(outs).spinach ?? 0).toBe(0);                              // ... but the load record is untouched: nothing links them
  });
  it('A6 (NOT COUNTED: pure-function model of PR #1085, whose evidence is its Playwright test) typing the same 12 crates twice (the retry after a refused read-back, hata-143h, PR #1085 open) is one order of 12', () => {
    const input = { customerId: 'c1', customerName: 'Μαρία', slug: 'spinach', cropName: 'Σπανάκι', day: D, crates: '12' };
    const empty: KlouvesOrders = { products: [], weeks: {}, skipped: 0, days: {}, clients: [] };
    const first = addCustomerOrder(empty, {}, input); if (!first.ok) throw new Error('s');
    const second = addCustomerOrder(first.orders, first.map, input); if (!second.ok) throw new Error('s');
    expect(tomorrowBoard(second.orders, second.map, D).ordered.spinach).toBe(12);
  });
  it('A7 a harvest on a planting that was later removed is counted by BOTH «cut today» and the store, or by neither', () => {
    const gone: Row[] = [{ ...plantings[0]!, deleted_at: 'x' }, plantings[1]!];
    const hv = [h('1', 'p-sp', `${TODAY}T05:00:00Z`, '7', 'store')];
    const cut = cutTodayBySlug(TODAY, hv, gone, crops).spinach ?? 0;
    const store = storeStock(TODAY, hv, gone, crops, {}, {}).find((l) => l.slug === 'spinach')?.store ?? 0;
    expect(cut).toBe(store);
  });
  it('A9 the three «cut in 7 days» numbers (Παραγγελίες tile, Παραγγελίες crop card, crop list) agree when the planting of a harvest was later removed', () => {
    const now = `${TODAY}T10:00:00.000Z`;
    const gone: Row[] = [{ ...plantings[0]!, deleted_at: 'x' }, { id: 'p-sp2', farm_id: F, crop_id: 'c-sp', status: 'growing' }];   // a second LIVE spinach planting, else the crop card does not exist
    const hv: Row[] = [h('1', 'p-sp', `${TODAY}T05:00:00Z`, '7', 'store')];
    const tile = cratesLogged(hv, now, 7);                                          // OrdersTab.tsx:19
    const card = supplyByCrop(now, crops, gone, [], [], hv, []).spinach?.cut7;       // Orders.tsx:132 (undefined here: no growing planting, no card)
    const list = recentPace('c-sp', gone, hv, TODAY, 7)?.crates;                    // Crops.tsx:59
    expect([tile, card, list]).toEqual([7, 7, 7]);
  });
  it('A8 half crates: orders keep quarters exactly, a half crate cannot be harvested (whole crates only)', () => {
    const o = orders({ [D]: { c1: { sp: 4.5 }, c2: { sp: 0.25 } } });
    expect(tomorrowBoard(o, MAP, D).ordered.spinach).toBe(4.75);
    const r = buildHarvest({ plantingId: 'p-sp', crates: '4,5', harvestedAt: `${TODAY}T05:00:00Z`, note: '', cutBy: 'w1' }, [], [], F, `${TODAY}T06:00:00.000Z`, 'id', plantings, []);
    expect(r.ok).toBe(false);          // a half crate is refused at cutting
  });
});
describe('(b) an unknown value is never treated as 0', () => {
  it('B1 a table that could not be read: nothing free, every crop «unreadable»', () => {
    const s = supplyByCrop(`${TODAY}T10:00:00.000Z`, [], [], [], [], [], [], true);
    expect(s.spinach).toMatchObject({ free: 0, unreadable: true });
  });
  it('B2 a cut with a time nobody can read is visible somewhere in the store line (not dropped)', () => {
    const hv = [h('1', 'p-sp', 'not a time', '9', 'store')];
    const line = storeStock(TODAY, hv, plantings, crops, {}, {}).find((l) => l.slug === 'spinach');
    expect(line).toBeDefined();
  });
  it('B2b DEMO (passes = the fact is absent): «cut today» has no place for a harvest it cannot date; only supplyByCrop.noTime (7-day number) says it', () => {
    const hv = [h('1', 'p-sp', 'not a time', '9', 'store')];
    expect(cutTodayBySlug(TODAY, hv, plantings, crops).spinach).toBeUndefined();   // today it is simply absent = «0 cut today»
    // the invariant would be: a harvest that cannot be placed on a day is reported (supplyByCrop.noTime does it for the 7-day number only)
    expect(supplyByCrop(`${TODAY}T10:00:00.000Z`, crops, plantings, [], [], hv, []).spinach?.noTime).toBe(1);
  });
  it('B3 a crate number nobody can read: the store line counts it apart (holds) ...', () => {
    const line = storeStock(TODAY, [h('1', 'p-sp', `${TODAY}T05:00:00Z`, 'abc', 'store')], plantings, crops, {}, {}).find((l) => l.slug === 'spinach')!;
    expect(line.unreadable).toBe(1);
  });
  it('B3b DEMO (passes = the fact is absent): «cut today» just omits an unreadable crate number, there is no flag', () => {
    const cut = cutTodayBySlug(TODAY, [h('1', 'p-sp', `${TODAY}T05:00:00Z`, 'abc', 'store')], plantings, crops);
    expect(cut.spinach).toBeUndefined();   // passes = it is absent, i.e. shown as 0 by FactsLine; nothing carries the «unreadable» fact
    expect(Object.keys(cut)).toEqual([]);
  });
  it('B4 «Αύριο φεύγουν» (Αποθήκη) total: an order for a product with no crop link is not silently left out of the number', () => {
    const o = orders({ [D]: { c1: { sp: 5, mystery: 10 } } });
    const b = tomorrowBoard(o, MAP, D);
    const shownTotal = Object.values(b.ordered).reduce((a, q) => a + q, 0);   // StoreStock.tsx:44, verbatim formula
    expect({ shownTotal, unmappedProducts: b.unmapped }).toEqual({ shownTotal: 15, unmappedProducts: 0 });
  });
  it('B5 the board fact «στην αποθήκη» carries a mark when crates of the crop have no destination (30 unknown)', () => {
    const line = storeStock(TODAY, [h('1', 'p-sp', `${TODAY}T05:00:00Z`, '6', 'store'), h('2', 'p-sp', `${TODAY}T05:10:00Z`, '30')], plantings, crops, {}, {}).find((l) => l.slug === 'spinach')!;
    const f = cropFacts('spinach', 20, 36, line, undefined);
    expect(line.unknown).toBe(30);
    expect(Object.keys(f)).toContain('unknownDestination');    // CropFacts has no such field
  });
  it('B6 a server order whose crop row cannot be found is not silently dropped from the day', async () => {
    const db = await newDb();
    await putLocal(db, READINESS_KEY, { migration: '0037' });
    await db.crops.put({ id: 'c-sp', farm_id: F, slug: 'spinach', name: 'Σπανάκι' });
    await db.customers.put({ id: 'cu1', farm_id: F, name: 'Μαρία', deleted_at: null });
    await db.customer_orders.bulkPut([
      { id: 'o1', farm_id: F, customer_id: 'cu1', crop_id: 'c-sp', crates_str: '5', for_day: D, status: 'open', deleted_at: null },
      { id: 'o2', farm_id: F, customer_id: 'cu1', crop_id: 'c-missing', crates_str: '9', for_day: D, status: 'open', deleted_at: null },
    ]);
    const { orders: o, map } = await loadOrders(db, F);
    const b = tomorrowBoard(o, map, D);
    expect({ ordered: b.ordered.spinach, unmapped: b.unmapped }).toEqual({ ordered: 5, unmapped: 1 });   // the 9 crates of o2 must show up somewhere (as «not counted»)
  });
  it('B7 the one-time move of own orders to the server does not drop an order whose crop row is not there yet', async () => {
    const db = await newDb();
    await putLocal(db, READINESS_KEY, { migration: '0037' });
    const added = addCustomerOrder({ products: [], weeks: {}, skipped: 0, days: {}, clients: [] }, {}, { customerId: 'cu1', customerName: 'Μαρία', slug: 'parsley', cropName: 'Μαϊντανός', day: D, crates: '12' });
    if (!added.ok) throw new Error('s');
    await putLocal(db, ordersKey(F), added.orders); await putLocal(db, mapKey(F), added.map);   // NO crops rows on this phone yet
    await moveLocalOwnerRecords(db, F);
    const kept = (await db.customer_orders.count()) + Object.keys(((await db.settings.get(ordersKey(F)))?.value as KlouvesOrders).days?.[D] ?? {}).length;
    expect(kept).toBeGreaterThan(0);    // the order is on the server OR still in the local file
  });
});
describe('(c) reserved or unsellable stock is never shown as available', () => {
  const now = `${TODAY}T10:00:00.000Z`;
  const links: Row[] = [{ id: 'l1', farm_id: F, planting_id: 'p-sp', job_id: 'j1' }];
  const sprays: Row[] = [{ id: 's1', farm_id: F, job_id: 'j1', product_id: 'pq', sprayed_at: '2026-12-09T08:00:00Z', phi_days: '7', rei_hours: '24' }];
  it('C1 a sprayed planting with no signed label (PHI unknown) or a running PHI is never counted as supply', () => {
    const s = supplyByCrop(now, crops, plantings, links, sprays, [], []).spinach!;
    expect({ free: s.free, heldOrUnknown: s.held + s.unknown }).toEqual({ free: 0, heldOrUnknown: 1 });
    expect(cropFacts('spinach', 4, 0, undefined, s).noCut).toBe(true);
  });
  it('C2 stock promised to another client: two clients ordered 10 each, the store holds 12: a number «available» does not exist, the facts carry no reservation', () => {
    const line = storeStock(TODAY, [h('1', 'p-sp', `${TODAY}T05:00:00Z`, '12', 'store')], plantings, crops, {}, {}).find((l) => l.slug === 'spinach')!;
    const f = cropFacts('spinach', 20, 12, line, undefined);
    expect(Object.keys(f).sort()).toEqual(['cutToday', 'inStore', 'noCut', 'ordered', 'slug']);
    expect(f.inStore).toBe(12);       // 12 «in store» next to 20 ordered; nothing subtracts the 10 already promised to the first client
  });
  it('C3 a load of a PAST day with no «Φορτώθηκε» is counted as unmarked (the function can); LoadsBoard.tsx:84 passes it only for today', () => {
    const cards = dispatchDay(orders({ '2026-12-08': { c1: { sp: 3 } } }), MAP, '2026-12-08');
    expect(unmarkedLoads(cards, '2026-12-08', {})).toBe(1);
  });
  it('C4 crates 20 days old stay in the store number with no limit (no shelf life, no discard record)', () => {
    const line = storeStock(TODAY, [h('1', 'p-sp', '2026-11-20T05:00:00Z', '12', 'store')], plantings, crops, {}, {}).find((l) => l.slug === 'spinach')!;
    expect(cropFacts('spinach', 3, 0, line, undefined).inStore).toBe(12);
    expect(line.ageDays).toBe(20);
  });
});
```

## 4. Minimal fixes (separate items, none done here)

| For | Minimal fix | Needs Bora first |
|---|---|---|
| A1, A2 | the two ids never match on a real phone, so first a way to say «this Κλούβες client is that Aloni customer» (a client↔customer matching like the product→crop «Αντιστοίχιση»), then a `twins` helper that counts a matched pair once everywhere (`tomorrowBoard`, `weekCratesByClient`, `dispatchDay`) and gives it ONE «Φορτώθηκε» key; until then show a visible «may be counted twice» line | Q1 (which source wins) and the matching |
| A3 | `OutRecord.from: 'store' \| 'direct'`; `outBySlug` debits the store only for `store` | Q4 |
| A4 | `markLoaded` / `undoLoaded` read and write inside one Dexie `rw` transaction on `settings` (as `addLocalOrder` in #1085) | none |
| A5 | store the order quantity in the load record; show «η παραγγελία άλλαξε μετά τη φόρτωση» when it differs or the line is gone; do not debit a gone line | Q5 |
| A6 | merge PR #1085 | none (review pending) |
| A7, A9 (B2, B3 only for damaged rows) | one shared harvest selector (`harvest → planting → crop` ignoring removed plantings, because crates exist) used by `cutTodayBySlug`, `storeStock`, `supplyByCrop.cut7`, `cratesLogged`, `recentPace`; it returns `{ crates, undated, unreadable }` and every screen says the two counts when above 0 | none |
| B4 | drop the cross-crop total in `StoreStock.tsx:44` (hata-67 already forbids totals) or add the `unmapped` note | none |
| B5 | `CropFacts.unknownDest` + «+ n χωρίς προορισμό» in `FactsLine` | none |
| B6, B7 | count unresolvable server orders in a visible «n παραγγελίες δεν μετρήθηκαν»; the move keeps an own line in the local file when its crop row is missing and retries | none |
| C3 | show `unmarkedLoads` for yesterday and earlier days too | Q4 |
| C4 | decide shelf life and a discard record before showing any «sellable» number | Q2 |

## 5. Formula proposal (needs Bora's confirmation; no [SET] threshold decides anything)

New Greek strings in this proposal («+ n άγνωστα», «χωρίς προορισμό», «1 παραγγελία σε δύο εφαρμογές: μετρήθηκε μία φορά») are DRAFTS awaiting glossary approval (rule 5).

Names: day D = the day being loaded (today before 12:00, else tomorrow); c = crop; all numbers in crates, quarters exact for orders, whole for harvest. «unknown» is a state, never 0.

1. **Ordered O(D,c)** = Σ order lines of day D for crop c, each real order once (a Κλούβες line and an Aloni line of the same customer, day and crop count once: Q1). Unlinked products are listed as «not counted: n crates, m products», not dropped. Unknown if the order read failed.
2. **Cut today C(c)** = Σ harvests of today's Athens day for c, whatever the destination. Plus `undated` and `unreadable` counts when above 0. Shown as a fact, never added to the store figure (part of it IS in the store).
3. **In store S(c)** = Σ harvests with destination `store` (readable, dated, day ≤ today) − Σ loads whose `from = store`. Harvests with no destination (U_dest) and unreadable ones are listed next to it as «+ n άγνωστα», never added. S is «άγνωστο» when no harvest of c has a destination.
4. **Still to load today L(c)** = O(today,c) − Σ confirmed loads of today for c (one per client×crop). Unmarked loads of any past day are listed too.
5. **Covered from the store tomorrow** = min(O(D,c), S(c)) when S and O are known; **to be cut or bought** = O(D,c) − S(c) when positive and both known. This is arithmetic, not a forecast: no yield is estimated (RULES.md GAP/HARV-FC are [SET]). A held or unknown planting adds nothing to either number and is named instead.
6. **Cut-able now (plantings)** = number of growing plantings whose gate is open (`harvestGate`); shown in plantings, never converted to crates.

Worked examples (fictional farm, Thu 10 Dec; today's code in brackets):

- **Ex.1 normal day.** Store holds 5 spinach from Wed (loads settled). 06:30 cut spinach 30: 20 to store, 10 direct to Maria's van for her 10 today. Today also Giorgos 6 from the store. 15:00 loads confirmed: Maria 10 (from direct), Giorgos 6 (from store). S = 5 + 20 − 6 = **19**. [today: Maria's confirmation also debits the store: S = 9, wrong by 10 (A3)]. Tomorrow's orders spinach: Maria 8 + Nikos 14 = O 22 → covered from store 19, to be cut 3.
- **Ex.2 held planting.** Rocket: parcel A free, parcel B sprayed 8 Dec with a SIGNED label PHI 7 days → held until 15 Dec, so B counts nothing. Coriander: planting sprayed with a product whose label is unsigned → unknown, counts nothing. Orders tomorrow rocket 10; today 12 rocket crates were cut to the store and 12 loaded (so S = 12 − 12 = 0 is KNOWN; with no store record at all S would be «άγνωστο», as today); card says «to be cut 10 · cut-able: parcel A (1 planting) · held: B until Tue 15 Dec · not counted». If rocket had 12 crates with no destination (a worker's old records) the card says S = «άγνωστο» + «12 χωρίς προορισμό», not 0.
- **Ex.3 Κλούβες order arrives late.** 12:10 Bora types Maria's spinach 8 for tomorrow in Aloni (`own:`). 20:30 he imports the Κλούβες backup, which holds the same order. [today: O = 22 + 8 = 30, no «από Κλούβες» mark because the client ids differ, and two «Φορτώθηκε» buttons (A1, A2)]. Proposal: O = 22, one pair line «1 παραγγελία σε δύο εφαρμογές: μετρήθηκε μία φορά», one button. At 21:30 Dimitris orders 6 rocket in Κλούβες after the driver's text was copied at 18:00: O(rocket) 16; the app cannot say the copied text is out of date (no import time versus copy time): NOT MODELLED, Q6.

Needs Bora to confirm how the farm works: Q1 which source counts when an order exists twice; Q2 does store stock carry to the next day, how long does it last, how is a discarded crate recorded; Q3 are half crates real (a crate split between two clients?); Q4 who records the dispatch, on which phone, and may each load say «from store / direct»; Q5 what happens to a load record when the order changes; Q6 is a second cut in the afternoon normal, and is Κλούβες' own «prepared» tick the same event as «Φορτώθηκε»; Q7 has he confirmed migrations 0036 and 0037 on the readiness card, and do workers pick «store / direct» when they log a harvest (UNKNOWN from the repo); Q8 when does a server order get status `sent`, and should a sent order still count as ordered (today it does: `orders/store.ts:23` filters only `cancelled` and deleted rows: EVIDENCE by code reading).
