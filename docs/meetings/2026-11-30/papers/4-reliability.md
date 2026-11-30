# 4 · Reliability / QA: bugs with failing probes (2026-11-30)

Checkout: `main` 7db392a (after `git fetch` + `reset --hard origin/main`, `npm ci`). I did not edit the repo; `git status` is clean. Nothing touched production or Supabase.

Probes live in `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/meeting/probes/`:
- **vitest + fake-indexeddb:** `reliability.test.ts` (R1–R9) and `rollover.test.ts`. Run from `app/` with `npx vitest run --config <probes>/vitest.config.ts`. Last run: **6 failed, 9 passed** (`run2.log`).
- **Playwright, Chromium 1243 at 375 px:** `e2e/wait-double-tap.spec.ts` (app build) and `e2e/live-worker-signedout.spec.ts` (e2e build with the mock backend). Config: `e2e/playwright.config.ts`. Last run: **2 failed** (`e2e-run1.log`). WebKit is not installable here.

Every red probe asserts the expected behaviour, so a red probe means the bug is on main.

## Confirmed bugs

### P0 (data loss / safety now): none

### P1-a · Photos taken after go-live are never uploaded, yet they show «sent» (data loss once LIVE)
- **Probe:** `reliability.test.ts` R3.
- **Actual:** `mark: sent | bytes uploaded: false`. Expected: «sent» only once the bytes are in Storage.
- **Code:** `uploadMedia` runs only inside `goLive` (`sync/golive.ts:56`). `syncOnce` (`sync/engine.ts:130`) and the runner never call it. The `media` op (row without bytes) is acked by `apply_ops`, so the record mark says «sent».
- **Effect for Bora:** after go-live every new photo (observations, agronomist's paper, fertiliser plan) stays only on that phone while the app says it was sent. If the phone is lost, the photos are lost, unless they are in a backup file.
- **Smallest fix:**
  - Add an optional `media?: MediaPut` to the runner deps (boot.ts already builds `httpMediaPut`). Call `uploadMedia(db, media, farm, 2)` after `push` in each round.
  - The mark of a `media` record stays «phone» until `media_up:<id>` is true.
  - A failed upload counts like a failed round.
- **Class:** hata (app only; bucket 0028 already exists).

### P1-b · A worker phone whose session dies turns into the OWNER app
- **Probe:** `e2e/live-worker-signedout.spec.ts` R10.
- **Actual:** `refreshes: 1 | owner tab bar shown: 1 | worker screen shown: 0`. The main text lists «Άλλα / Αρχείο ψεκασμών / Αποθήκη / Πελάτες / Ταμείο / Εργάτες…». Expected: the worker screen stays, or a «sign in again» screen.
- **Code:**
  - `ui/App.tsx:56`: `isWorkerAccount` needs `session.value`.
  - `auth/gotrue.ts:59`: a refused refresh (400/401) clears the session.
  - `WorkerApp.tsx:82` returns null without a session.
  - So the phone falls through to the owner shell on the REAL farm id.
- **Effect:**
  - The owner removes a worker, or her token is revoked. Her phone then shows owner screens over the farm data it pulled.
  - She can add parcels, sign labels and record sprays locally on the real farm. A local label sign-off feeds this phone's own harvest/REI gate.
  - The same happens after a plain «Αποσύνδεση» on a worker phone.
- **Smallest fix:**
  - Remember the role on the phone (`putLocal('role','worker')` when the invitation is claimed).
  - Without a session, a worker phone shows a «Συνδεθείτε ξανά» screen, never the owner shell.
  - e2e: refresh refused → no `nav.tabs`, no write buttons.
- **Class:** hata (app only).

### P1-c · The waiting period is shown ending a DAY EARLY on Σήμερα's top card and in the «Κοπή»/wait sheets
- **Probe:** `reliability.test.ts` R5.
- **Actual:** the end instant is `2026-12-03T22:30:00Z` (Fri 4 Dec 00:30 Athens). The hero «Αναμονή λήγει» says **«Πέμ 3 Δεκ»**, while the card line on the same screen says «4 Δεκ, 00:30».
- **Code:** `formatDate(x.at.slice(0, 10))` takes the UTC date of an instant:
  - `ui/Today.tsx:308`
  - `ui/TodaySheets.tsx:84`
  - `ui/WaitSheet.tsx:19` (`day()`, used for «until» and «ends»)
  - Same pattern, harmless: `ui/EditTrail.tsx:23`.
- **Trigger:** any PHI/REI end between 00:00 and 02:00/03:00 Athens, i.e. a spray or a typed end time in those hours, or an REI in hours.
- **Effect:** the most prominent line tells Bora the waiting period ends the day before it does. The harvest gate itself is correct and still blocks. This breaks «never shortens a PHI» in wording.
- **Smallest fix:** one helper `athensDayOfInstant(iso)` (Intl Europe/Athens, as `summary/today.ts dayOf`) used in these four places, plus this probe as a unit test. About 20 lines.
- **Class:** hata.

### P2-a · A sync request that never answers blocks every later round, silently
- **Probe:** R1.
- **Actual:** `first round: still running | later ticks: skipped ×5 | syncError: undefined`. Expected: a timeout ends the round as failed and `syncError` is set.
- **Code:**
  - `sync/http.ts`: `fetch` has no timeout or `AbortController`.
  - `sync/run.ts`: the `busy` flag stays true, and every tick returns `'skipped'`.
- **Effect (once LIVE):** this is farmOS's «spinner forever». Behind a captive portal or a half-open mobile link the chip keeps a calm «N σε αναμονή» and nothing goes up until the app is killed.
- **Smallest fix:** a 30 s `AbortSignal.timeout` on each call in `httpTransport` and `httpMediaPut`. An abort throws, so the runner sets `syncError`.
- **Class:** hata.

### P2-b · Signed out with records waiting: the chip says a calm «1 waiting» forever
- **Probe:** R2.
- **Actual:** `tick: skipped | syncError: undefined | chip: {"keys":[{"key":"sync.pending","n":1}],"tone":"calm"}`. Expected: a warn chip «Συνδεθείτε ξανά για να σταλούν».
- **Code:** in `sync/run.ts:37` the transport is undefined, so the round returns 'skipped' and nothing is recorded. `syncChip` has no «signed out» input.
- **Also:** the «Αποσύνδεση» button (`ui/SignIn.tsx:41`) does not warn about unsent records. They stay on the phone and go out under the next account that signs in. An owner's ops sent with a worker token are refused for good.
- **Smallest fix:**
  - A `signedOut` input in `syncChip` (sync enabled && no session) gives a warn chip with the key `sync.signin`.
  - The sign-out button asks first when `unsentOps > 0`.
- **Class:** hata.

### P2-c · The phone clock alone opens the harvest gate; no clock-sanity check exists
- **Probe:** R6.
- **Actual:** with the phone clock 8 days fast, `buildHarvest` returns **ALLOWED** for a planting whose signed 7-day PHI started yesterday. There is no warning.
- **Expected:** a stored time anchor and a warning before a gate opens.
- **Code:** `spray/harvest.ts:76` gates at the phone's `now`, and nothing anywhere compares clocks (grep: no skew logic).
- **Already safe:** the server re-checks at its own `now()` and refuses future times (0032:43, 0022:60), but only after LIVE and only after the record has been made.
- **Effect:** a worker phone with a manually set wrong date says «free to cut».
- **Smallest fix (app only):**
  - On each sync round read the HTTP `Date` header and store the offset.
  - Offline, keep the newest `created_at`/pulled time seen. A `now` earlier than that is a backwards clock.
  - When |offset| > 10 min, show a red «η ώρα του κινητού είναι λάθος» line and keep the harvest gate closed until the clock agrees again (never open a gate on a suspect clock).
  - Store `device_at` next to the server's `received_at` (already set server-side).
- **Class:** hata. Bora decides only the warning text.

### P2-d · A double tap on «Αποθήκευση» of the waiting-period entry writes two amending rows
- **Probes:** `e2e/wait-double-tap.spec.ts` (real app: `amending rows after a double tap: 2`) and R7 (unit: `in force: 2`).
- **Code:** `ui/Sprays.tsx:56` `WaitEntry` has no `useSubmit` guard.
- **Effect:** two «heads» of one spray stay in force on the phone (the D3 fork). The server allows one correction per row, so after LIVE the second is refused for good and shows as «not accepted».
- **Same missing guard on inserting buttons (code read, not probed):**
  - `TomorrowNotes.tsx:52` (two identical day notes)
  - `TargetBlock.tsx:77`
  - `SignOff.tsx:56`
  - `LabelUses.tsx:89`
  - `RegisterFillIn.tsx:52`
- **Smallest fix:** wrap these handlers in the existing `useSubmit` (`disabled={busy}`), plus a dblclick e2e.
- **Class:** hata.

## Earlier findings re-run (old probes `eval/work-data/probes`, on 7db392a)

- **Fixed (probe now green):**
  - D4 Demo setting queued
  - D5 Demo keys in backup
  - D6 dismissed → «sent»
  - D7 clock-ordered send (op_seq)
  - D8 restore op
  - D9 append-only guard
  - D10 reset reconcile (ev-33)
  - D14 pulled shape (from-server.ts, which rounds timestamps up)
- **Still red, already queued (do not re-queue):**
  - D3 correction fork (ev-31 part 2, bora-bekliyor)
  - D11 two-device whole-row overwrite (ev-38, needs SQL, «Bora kararı»)
  - D12 outbox never pruned (ev-51)
- **Not re-verified:**
  - D13 `parseInstant` still rejects `+00:00`, but every pulled row now goes through `fromServer`, so it no longer bites.
  - D1/D2 fail inside the old probe because `buildCorrection` now refuses the probe's time input. ev-32 (#764) reports the copy columns and actor fix as merged.
- **3-engine:** the latest merges (ev-34, ev-35, ev-16) claim fixes for BUG-7/8/9/10/12/14/15/16. I did not re-run `work-engine/bugs.test.ts`; the engine team should.

## Things that look fine (don't chase)

- **`navigator.storage.persist()` IS called.** It runs at every start (`db/index.ts:47`) and again on the first standalone start (`:49`). `persisted()` is shown in Backup with a warning (`backup/warnings.ts`). Research B2 («never calls») is wrong for current main.
- **Service-worker update and build id:**
  - `registerType:'prompt'`, `reg.update()` on every `visibilitychange→visible` and hourly (`pwa/update.ts:48-53`).
  - The update is applied by itself only when hidden and nothing is typed.
  - The build id `version · commit` comes from `__APP_VERSION__` and is shown in More.
- **Greek decimal comma (R8, green):** every dose, area, qty, water, analysis, money, seed, fert, kc/flow and m³ field goes through `rules-core parseDecimal`:
  - «0,6»→0.6 and «1,5 »→1.5.
  - «1.234,5» and «1.000» stay unknown (refused, never guessed); empty = missing.
  - Stored values are canonical (`0.025`). `field_work` keeps the typed text, and the server accepts `[.,]` there.
  - Only display helpers use `parseFloat` (`plantings/marks.ts`, `map/geo.ts`, `ParcelYield`). ev-43 already covers «1.250,50» in Ταμείο.
- **DST:**
  - PHI/REI are exact UTC-second arithmetic: 7×24 h on both DST weekends (R9 green).
  - A typed Athens time in the skipped hour is refused, and in the repeated hour the later instant is taken (`spray/time.ts`, green).
  - Day keys use Athens `Intl` or noon-UTC arithmetic (sparkline and harvest table green across both DST weekends).
- **Year rollover 31 Dec→1 Jan (rollover.test.ts, green):** `athensToday` flips at Athens midnight; `nextDay`, `mondayOf` (2027-01-01 → 2026-12-28), `daysLate`, `groupJobs`, `yearCompare`, `todaySummary` and `cratesPerDay` are all correct. There is no season model, so there is no «defaulted to last year».
  - Minor, not counted: Ταμείο keeps the year chosen at mount if the screen stays open past midnight.
- **Retried sync ops:** the `op_id` is idempotent (`duplicate`=ack), a phone transaction is one group, and refused ops are kept.
- **Photo re-upload:** the path is `<farm>/<uuid>` with `x-upsert:false`; 409 = already there; no overwrite is possible. The same bytes are stored once (sha256).
- **«Delete data on this phone»** is closed while anything is unsent, rejected or dismissed (`unsentOps`), and it needs a backup from the last 15 min.
- **Worker «sent» honesty:** marks come only from server acks (`sync/marks.ts`), and the saved line says «will be sent when there is signal». iOS has no Background Sync, and rounds run on open, `online` and `visible`, which is the right design.
- **Legal timestamps:** the server sets `received_at := now()` and refuses future spray/harvest times.
- **hata-3** (`register-v2.spec.ts:78`): it is fixed in #752 (the register waits for all 8 tables). `--repeat-each=12` on the whole spec gave **60/60 passed** in Chromium. WebKit was not checked here.

## Count

**Confirmed new bugs: 7 — P0 0 · P1 3 · P2 4 · P3 0.**
- All 7 are «hata» (app only, no SQL). R6 needs one wording decision from Bora.
- Already-queued reds re-confirmed: D3 (ev-31), D11 (ev-38, «Bora kararı», SQL) and D12 (ev-51).
