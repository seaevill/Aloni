# hata-114 report: screens that hold farm-bound state without a farm tag (audit, no code change)

> Team decision (sağ kol, 2026-12-03): instead of the nine per-screen jobs in section 4, ONE structural job is queued, hata-115: when the active farm changes, the open sheet closes and the farm-bound screen remounts, plus a save-time farm check in SprayForm (regulatory record). The «Decision for Bora» alternative (Undo without switching farm) is not needed if hata-115 holds; it is not sent to Bora (team decision under his 28 Nov delegation).

Base: origin/main b88e263b (after #1022). Date 2026-12-03. Read-only worktree `scratchpad/wt/h114`. Probe: Playwright on the Chromium fallback, own port 4965, own build, spec and config deleted afterwards (worktree is clean). Everything marked "measured" was run; "read" = koddan okundu.

## 1. Which paths really change the farm while a screen stays mounted

Every assignment to `activeFarm.value` (grep over `app/src`): `MoreSettings.tsx:29` (picker), `db/demo-load.ts:17,28,37` (loadDemo, loadDemoSeason, deleteDemo), `SignIn.tsx:40` (worker adopts a farm), `Backup.tsx:69` (restore), `App.tsx:58` and `db/index.ts:34,40` (start-up, before the first render: App returns null until `workerViewRead`). Sync never assigns it. The role switch (worker app vs owner app) unmounts the whole tree.

Only one tab screen is mounted at a time, so the real question is who is mounted when the farm changes:

| Path | Mounted while the farm changes | Duration |
|---|---|---|
| P1 Άλλα → Ρυθμίσεις: picker, «Φόρτωση επίδειξης», «Αφαίρεση επίδειξης», Backup restore, SignIn adopt | only the settings screen (MoreSettings, Backup, SignIn, GoLive) | none of the listed screens is mounted |
| P2 Today / Crops / `screens.tsx` empty-state «Φόρτωση επίδειξης» (`Today.tsx:224`, `Crops.tsx:81`, `screens.tsx:33`) | the empty screen that asked for it | rows are empty, nothing to leak; only the one-read window below |
| **P3 Undo toast «Αναίρεση» after «Αφαίρεση επίδειξης»** (`MoreSettings.tsx:53` → `runDemo('settings', loadDemo)`) | ANY tab, any open form or sheet, any More sub-view, because `Toast` is global (`App.tsx:96`) and `loadDemo` ends with `activeFarm.value = DEMO_FARM_ID` (`demo-load.ts:28`) even if the user was on the real farm | 5 s timer; the timer stops while the toast has focus (`Toast.tsx:pause`), so no hard limit |

So P3 is the only path into the screens on the list. It always goes real -> Demo. Nothing goes Demo -> real while a data screen is mounted.

Two kinds of staleness follow:

* **Window**: component state is kept for one async read after the switch (about 2 frames).
* **Draft/view state**: anything the user typed or opened (`useState` for a form, a viewer, an input) is NOT reset by a farm change and stays until the user leaves the screen. If its save reads `activeFarm.value` or a `farm` const re-read on render, the draft lands in the NEW farm.

## 2. Table

Window = until the effect keyed by `farm` has re-read (measured ~30-110 ms on Today, ~34 ms / 2 frames on the Customers list). "Draft" = persists until the user leaves.

| screen | mounted across switch via | writes old-farm/old-draft data under the new farm? (file:line) | shows old-farm data (duration) | evidence |
|---|---|---|---|---|
| `useRows.ts:27-39` | P3, P2 | no (read hook). It keeps `state` (old rows) and only replaces it when the new read resolves; no farm tag | old rows with the new farm label: window, Today frames 2739-2849 ms staged (~30-110 ms) | measured (S1) |
| `useWeather.ts` | P3, P2 | no | window (one read) | read |
| `TodayDone.tsx:23-25` | P3, P2 (Today) | no write call in the file | window | read |
| `StoreStock.tsx:22-25,35-47` | P3 (Orders tab) | no write call | window | read |
| `HarvestHistory.tsx:23` | P3 (History) | no | none: rows are filtered by `r.farm_id === activeFarm.value`; only `phoneDest` (line 21-22) is one-read stale | read |
| `TomorrowSheet.tsx:41-42` | P3 (sheet keyed by crop slug, valid in both farms) | `markLoaded`/`undoLoaded(db, farm, ...)` with `crates` taken from `data` loaded for the old farm: only if the tap lands inside the window (~30 ms) | window | read, theoretical |
| `Photos.tsx:38,43,57+` | P3 (Άλλα → Φωτογραφίες) | no (`pick` stores under `realFarmId`, line 50) | the full-size viewer `open` (line 38) keeps the OLD farm's photo until the user closes it; the list underneath refreshes | read; **draft/view state, visible** |
| `WaterCard.tsx:29-34` | P3, but its parent `ParcelDetail` unmounts after the read (`Parcels.tsx:40-41`: `shown` is undefined in the new rows) | `putLocal(key(farm), {...kcs})` merges old `kcs` into the new key, only inside the window | window | read, theoretical |
| `CropPace.tsx:21,27` | same, parent `CropDetail` (`Crops.tsx:50,70`) | `save(next)` merges old `plans`, window only | window | read, theoretical |
| `Money.tsx:49` (`append`), form `view` state line 42 | P3 (Άλλα → Ταμείο, new-entry form open) | **YES**: a typed «new entry» form is saved with `appendMoney(db, farm, e)` where `farm` is the new one. A correction `from` (amends) throws `amends a missing row` (ledger.ts:230), so only NEW entries leak | draft: until the form is left | **measured (S2)**: typed 123 under the real farm, Undo, Save -> `money:<DEMO>` has the entry |
| `Customers.tsx:50-51,109-124` | P3 (Παραγγελίες → Πελάτες) | **YES** for the new-customer form (`NewCustomer`, line 51: `putLocal(db, key(farm), ...)` or `put(db,'customers', buildCustomer(.., farm, ..))`): a real person's name and phone go into the Demo farm. The order draft in `CustomerPage` is guarded by `shown` (list.find) and only leaks inside the window | list: ~34 ms (2 frames) showing the real customer under the Demo ribbon; form draft: until left | **measured (S3, S5)** |
| `RecurringJobs.tsx:18-22` | P3 (Today -> jobs sheet) | **YES by reading**: the add form state (`title`, `weekday`, `adding`) survives; `addRule(db, farm, ...)` writes to the new farm | draft | read (same shape as TomorrowNotes, not measured) |
| `SeedCard.tsx:17-20` | parent `CropDetail` | window only (parent gone after the read) | window | read, theoretical |
| `FertPlanCard.tsx:22-35` | parent `PlantingSheet` via `PlantingById` (`find` -> not-found sheet) | window only (`addItem`, `setPhoto` use `farm` + old `plantingId`) | window | read, theoretical |
| `FieldWorkCard.tsx:24-33` | parent `ParcelDetail` | window only | window | read, theoretical |
| `KaekCard.tsx:11-19` | parent `ParcelDetail` | window only | window | read, theoretical |
| `WorkerCard.tsx:20-41` | sheet by worker id; `worker` not found after the read -> not-found sheet (line 34) | window only | window | read, theoretical |
| `TomorrowNotes.tsx:22,38-41` (and `WorkerApp.tsx:247`) | P3 (Today -> jobs sheet) | **YES**: the note typed under the real farm is saved to the new one. Local mode: `putLocal(key(farm), [...local, note])` line 41; server mode: `put(db,'day_notes', buildDayNote(.., farm, ..))` line 38-40. Also lines 26-31: the auto-migration effect has deps `[server, local.length, farm]` and runs with the stale `local` of the old farm: it would copy old notes to the new `farm` and delete the new farm's local key with NO tap, but only when `server` is on AND `local` is still non-empty at the switch (in-flight or failed migration) | draft | **measured (S4)** for the draft; the effect is read, theoretical |

Found by grep, NOT on the job list (same cause, so reported):

| screen | mounted across switch via | writes under the new farm? (file:line) | shows | evidence |
|---|---|---|---|---|
| **`SprayForm.tsx:73-90`** (spray record, regulatory) | P3 (Today -> spray form open) | **YES**: `buildSpray(input, ctx, activeFarm.value, ...)` never checks that planting/product/worker belong to the farm and «is never refused because of the label» (comment line 33-35); `putMany(db, [jobs, job_plantings, job_spray, ...])` line 79 stores a real-farm spray with the Demo `farm_id`, the form closes with `onDone(true)`, the real farm has no record | draft | **measured (S6)**: real farm sprayed (planting, product, worker, dose, lot), Undo, Save: `job_spray` 7 -> 8 rows, ALL `farm_id = DEMO`, real farm 0 |
| `JobForm.tsx:32` | P3 | `buildJob(.., activeFarm.value, ..)`, same pattern | draft | read, not measured |
| `HarvestForm.tsx:35,93,97` | P3 | `farmId = activeFarm.value` default re-evaluated each render; `buildHarvest(.., farmId, ..)` + `saveDestination(db, farmId, ..)` | draft | read, not measured |
| `ObservationForm.tsx:27,32` | P3 | `storePhoto(db, activeFarm.value, ..)` and `buildObservation(.., activeFarm.value, ..)` | draft | read, not measured |
| `ParcelCut.tsx:18,35`, `TargetBlock.tsx:36,41,49` | parent `ParcelDetail`/`CropDetail` unmounts after the read | window only | window | read, theoretical |
| `ParcelForm.tsx:42` and the other generic forms | - | none: they write with `realFarmId.value` (fixed), not the active farm | - | read, safe |
| `Orders.tsx:41`, `AgronomistSheet.tsx:17`, `cx/WeeklyReport.tsx:48`, `HarvestHistory.tsx:23` | - | models of the right pattern: `if (activeFarm.value !== farm) return` / filter by `farm_id` | - | read |

Safety rule 4 (Demo and real data never mixed): **broken today** through P3, measured four times: a real spray record (S6), a real money entry (S2), a real customer's name and phone (S3) and a real-farm note (S4) are written into the Demo farm. The Demo farm is never synced and disappears with «Αφαίρεση επίδειξης», so the real record is silently lost; for the spray form this is a missing regulatory record (the form even closes as if it had saved).

## 3. Proposed jobs (most important first)

Common smallest piece, first used by hata-115: a tiny hook in a new file `app/src/ui/useOpenFarm.ts`:
`useOpenFarm(onLeave)`: remembers `activeFarm.value` at mount in a `useRef`; an effect on `activeFarm.value` calls `onLeave()` the moment it differs; returns `same()` for a last check at save time. Behavior on a switch: the form closes, nothing is written (a draft is lost, which is better than a record in the wrong farm; no new Greek text needed).

Decision for Bora (alternative root fix, one question): make «Αναίρεση» of «Αφαίρεση επίδειξης» restore the Demo data WITHOUT switching the active farm (loadDemo gets a `{ switchFarm: false }` for the undo; the picker in Άλλα → Ρυθμίσεις switches). That closes P3 for every screen at once and turns everything below, except hata-115 as defence in depth, into theoretical. Needs Bora's yes because the Undo would no longer take you back into the Demo view. Entry for `bekleyen_kararlar`.

1. **hata-115** · title: «SprayForm: çiftlik değişince form kapansın, kayıt yanlış çiftliğe yazılmasın» · red test first: vitest render of `SprayForm` with `activeFarm=A`, planting/product/worker chosen, then `activeFarm.value = DEMO` and click save: expect `putMany` not called and `onDone(false)` called (red on main: `putMany` is called with `farm_id = DEMO`). Plus ONE e2e: real farm `setup()`, remove Demo, fill the spray form, Undo, save -> `job_spray` of the real farm unchanged and no new DEMO row (the S6 flow, 14 s). Smallest fix: `useOpenFarm(() => onDone(false))` in SprayForm and `if (!same()) return` at the top of `save`. Note: SprayCalcSheet is hata-113 in wt/h113: do not touch it; this is a different file.
2. **hata-116** · «HarvestForm: açılış çiftliği değişirse kapat» · red: same render test (`buildHarvest` + `saveDestination` must not run with a farm other than the one at open). Fix: same hook; `farmId` default taken once at mount.
3. **hata-117** · «JobForm: çiftlik değişince iş kaydı yazılmasın» · red: same; fix: same hook (`JobForm.tsx:32`).
4. **hata-118** · «Ταμείο (Money): açık kayıt formu çiftlik değişince kapansın» · red: render `Money`, open the new-entry form, type an amount, `activeFarm.value = DEMO`, save: `putLocal` must not write `money:<DEMO>`; fix: `useOpenFarm` resets `view` to `{kind:'main'}` (Money.tsx:42) and `append` returns when `!same()`. (e2e S2 reproduces it in 7 s if wanted.)
5. **hata-119** · «Πελάτες: yeni müşteri formu çiftlik değişince kapansın (kişisel veri Demo'ya girmesin)» · red: render `Customers`, open `NewCustomer`, type name and phone, switch farm, save: nothing written to `customers:<DEMO>` or the `customers` table; fix: reset `adding` and `open` on a farm change (Customers.tsx:36-40,42) and guard `onSave` with `same()`. Also covers the list flash (S5) because `list` is reset to undefined on the change.
6. **hata-120** · «TomorrowNotes: yazılan not çiftlik değişince başka çiftliğe gitmesin» · red: render, type text, switch farm, add: no `putLocal`/`put` for the new farm; fix: clear `text`, `local`, `server` on a farm change and guard `add`; also add `farm` to the migration effect's own guard (line 26: skip when `local` was loaded for another farm: keep the farm in the state as hata-112 did). Applies to `WorkerApp.tsx:247` automatically.
7. **hata-121** · «RecurringJobs: ekleme formu çiftlik değişince sıfırlansın» · red: render, type a title, switch farm, save: `addRule` not called for the new farm; fix: reset `adding/title/weekday` on a farm change, guard `save` (RecurringJobs.tsx:22). Read-only evidence (not measured): the red test will show it.
8. **hata-122** · «ObservationForm: gözlem ve fotoğraf çiftlik değişince yazılmasın» · red: render, fill, switch farm, save: `storePhoto`/`buildObservation` not called with the new farm; fix: same hook (`ObservationForm.tsx:27,32`).
9. **hata-123** · «Photos: açık tam boy fotoğraf çiftlik değişince kapansın» (visible, no write) · red: render with `open` set, switch farm: the viewer is closed. Fix: `useOpenFarm(() => setOpen(undefined))`.
10. **hata-124 (optional, recommended low)** · «useRows ve useWeather: durumu çiftlik etiketiyle tut» · red: the hata-112 style render test: mount a consumer under farm A, switch to B, assert EVERY render never returns A's rows (main fails the same way #1022's 2 of 4 did). Fix: `{farm, rows}` in state, return `{rows: null}` until `farm === activeFarm.value`. It closes the ~30-110 ms window for TomorrowSheet, WaterCard, CropPace, SeedCard, FertPlanCard, FieldWorkCard, KaekCard, WorkerCard, ParcelCut, TargetBlock, Today at once, but those are not reachable in a way a thumb can use (see DECISIONS line). Keep it as a cheap hardening job after 115-123.

Already closed by reading, no job: HarvestHistory (filters by `farm_id`), ParcelForm and the generic forms (use `realFarmId`).

## 4. DECISIONS.md line (English)

`- 2026-12-03 · hata-114 · Audit of screens that keep farm-bound state without a farm tag (after #1022): the only real user path that changes the farm while a data screen is mounted is the global «Αναίρεση» toast of «Αφαίρεση επίδειξης» (loadDemo ends with activeFarm = Demo); the settings paths (picker, load, delete, restore, sign-in adopt) mount only the settings screen. Measured on the Chromium fallback: forms whose draft survives the switch write it under the NEW farm (SprayForm, Money, Customers, TomorrowNotes: real-farm data lands in Demo; jobs hata-115..hata-123). The remaining listed screens (useRows, useWeather, TodayDone, StoreStock, HarvestHistory, TomorrowSheet, WaterCard, CropPace, SeedCard, FertPlanCard, FieldWorkCard, KaekCard, WorkerCard, ParcelCut, TargetBlock) show or hold old-farm state only until the next IndexedDB read (about 2 frames: 30-110 ms measured on Today, 34 ms on the Customers list) and their parents unmount when the entity is missing in the new farm's rows; a write inside that window needs a tap within one read, so they are closed as theoretical, with hata-124 (farm-tagged useRows/useWeather) as optional hardening.`

## 5. Defter line (Turkish)

`- 2026-12-03 · hata-114 · Çiftlik değişimini tarayınca önce «değişim hangi yollardan, hangi ekran bağlıyken olur» sorusunu çöz (burada tek yol global Αναίρεση toast'ıydı, ayarlar yolları yalnız ayar ekranını bağlı tutuyor); sonra yazılan durumu iki sınıfa ayır: bir okumalık pencere (≈30-110 ms, kuramsal) ve kullanıcının yazdığı taslak (çiftlik değişince sıfırlanmıyor, kayıt YENİ çiftliğe gidiyor, gerçek yolla 4 ölçümde Demo'ya düştü). Ölçerken kendi derlemeni kendi portunda sun, spec'i ve yapılandırmayı sil; node_modules için sembolik bağ kullandıysan onu da kaldır.`

## 6. Probe notes (what was run)

Build: `vite build --outDir dist-h114` from the worktree (symlinked `node_modules`), `vite preview --port 4965`, Chromium 1243, 375x812. Scenarios, all via the real path (real farm with one parcel -> «Φόρτωση επίδειξης» -> picker back to the real farm -> «Αφαίρεση επίδειξης» -> within 5 s the screen -> «Αναίρεση»): S1 Today per-frame sampler (farm label flipped at 2739 ms, content staged 497 -> 990 -> 1291 -> 1328 chars through 2849 ms); S2 Money draft -> `money:<DEMO>` got the entry; S3 NewCustomer draft -> `customers:<DEMO>` got the real name and phone; S4 JobsSheet note draft -> `tomorrow_notes:<DEMO>` got the note; S5 Customers list per-frame sampler (real customer under the Demo ribbon 2603 -> 2637 ms); S6 SprayForm draft via the repo's `setup()` and `spray()` helpers -> `job_spray` 7 -> 8, all DEMO. Server on 4965 stopped, `dist-h114`, probe spec and config removed; `git status` of the worktree is clean; nothing changed in /home/user/aloni. WebKit not run (not installed here); the logic is engine independent, only the exact millisecond windows would differ.
