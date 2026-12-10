# op-1: safe order of #922, #973, #975, #979, #1085 (analysis only, 2026-12-10)

Scope: Bora, 10 Dec: «Prioritise the open security and data-integrity problems. For #922, #973, #975, #979 and #1085 work out the dependencies, the regression tests and the safe order of applying. Never apply live SQL without explicit human approval.» and «Separate the findings into evidence, estimate and unknown.»

What this file is: a reading and a local test run. Nothing was changed on any of the five branches, nothing was merged, nothing was applied, production was not read (no Supabase MCP tool other than `search_docs`, no `execute_sql`, no secrets). The only things written are this file and a few throwaway local worktrees and a private local PostgreSQL (data dir `/var/tmp/op1-pg`, port 54399, nobody else uses it).

Labels on every claim:
- **EVIDENCE**: a command, a file:line, a run id or a log I produced or read. The command is named.
- **ESTIMATE**: my reasoning. It can be wrong; the label says what would settle it.
- **UNKNOWN**: I could not establish it; the label says what would settle it.

Base of all comparisons: `origin/main` = `3c90e1ac` when the analysis ran; main is now `518fd604` (docs-only commits since, no fact here is affected) (EVIDENCE: `git rev-parse origin/main`). Local database: PostgreSQL 16.15 + PostGIS 3.4 (EVIDENCE: `select version()`, `select postgis_version()`); the CI `sql` job uses the image `postgis/postgis:16-3.4` (EVIDENCE: `.github/workflows/ci.yml:148`), so the major versions match. The production Postgres major version is UNKNOWN (settle: Supabase dashboard, Project Settings, Infrastructure).

## 0. Summary

**Proposed order, one line:** (0) Bora's read-only pre-flight, then #922 (0043) alone: merge, dry-run, apply, verify; then #973 (0044) alone after a refresh and re-review; then #975 (+ #979 stacked) only after 0044 is verified AND after a refresh that fixes one real conflict and one failing main test; #1085 is app-only, independent, and waits for Bora's decision on its third RED; hata-90 (0045), hata-126 and ev-46 (0046) come after, one at a time.

**Top 3 risks**
1. An archived (ex-)worker still has live server access today, and nobody knows how many accounts that is: #922 is review-complete and the only unmerged fix, but the production count is UNKNOWN until Bora runs RUNBOOK §18 (read-only). Also UNKNOWN: whether 0042 is really applied (the task text says so; the repo says the opposite, see §2).
2. #975 (the phone half of ev-38) is NOT mergeable as approved: it conflicts with main in `app/src/sync/engine.ts` and, after a hand merge, breaks main's own test `offline-d05-acceptance` (3 of 3 runs). Its strongest test (two real phones against real PostgreSQL) never runs in CI. Without #975, #973 protects nothing (the design note says so).
3. #1085 (orders counted twice) is stopped at its third RED; the unfixed bug means a crate count that Bora loads for a customer can be wrong. The failing test is the PR's own, with a likely flaky helper.

## 1. Dependency diagram (text)

```
main (migrations 0001-0042 in the repo; production state of 0042: see UNKNOWN U1)
 |
 +-- #922  0043 hata-63  (archive ends access)             [SQL, Bora merges + applies]
 |      |  files shared with #973: supabase/tests/run.sh, supabase/tests/ev38.sh (text conflict, 2 trivial)
 |      |  feeds: #988/hata-93 (merged, dormant until 0043 is applied), hata-94 (phone sentence)
 |      v
 +-- #973  0044 ev-38 B  (row version check in apply_one/apply_ops)   [SQL; applied AFTER 0043]
 |      |  0044's guard needs apply_one/apply_ops exactly as 0042 left them (0043 does not touch them)
 |      v   "0044 must be APPLIED before the phone half is merged"
 +-- #975  ev-38 C phone  (sends `base`)   [app + supabase/tests, so Bora merges]
 |      v   stacked (base branch = #975's branch)
 +-- #979  conflict shows what was typed   [app only]
 |
 |   after 0044 is applied (same SQL chain, one at a time, numbers not yet taken):
 +-- hata-90  worker observation fix  -> 0045 PROPOSED (derived from 0044's apply_one; red test on branch 1203-hata-90-observation-red)
 |      v
 +-- hata-126 re-send rejected worker observations (phone; needs hata-90 APPLIED)
 +-- ev-46    applied_ops read scope -> 0046 PROPOSED (its item text still says 0043: stale; must not be 0043)

 #1085 hata-143h  (phone only, no SQL)  -- independent of all of the above;
        same files as #1195 (ar-6a) and #1107 (Customers.tsx): textual overlap only
```

Only two open PRs carry migration files: #922 (0043) and #973 (0044). EVIDENCE: `git ls-tree -r` of every remote branch for `supabase/migrations/004[3-9]*`/`005*`, plus the open-PR list (`gh api repos/.../pulls?state=open`). Branch `origin/ev38d` also holds a 0044 file (older copy, no PR). No number collision exists today. #973 is titled «[blocked on #922]» but is open at the same time as #922, which Bora's «one at a time» rule does not allow in spirit (ESTIMATE: it is harmless while blocked; recommend the sağ kol turns it into a draft until #922 is applied, `POST .../pulls/973/ccr/convert_to_draft`).

## 2. Facts that hold for all five

- **Apply pipeline applies everything pending.** `supabase-migrate.yml` runs `supabase db push`; it applies every file in `supabase/migrations/` that the history table does not have. EVIDENCE: workflow header lines 1-10. Consequence: the dry-run must list EXACTLY one new file at each step, or Bora stops. (This is also what makes «one SQL PR at a time» real: only one file may be on main.)
- **The guard needs the exact commit green** (`check`, `sql`, Workers Builds) and runs from `main` only (job `guard`, `supabase-migrate.yml:38`). So a PR can be applied only after Bora merged it and main's merge commit is green.
- **0042 in production: UNKNOWN (U1).** The task text says 0001-0042 are applied. The repo disagrees: `app/src/settings/readiness.ts:6` still has `EXPECTED_MIGRATION = '0041'`; `supabase/tests/phone-columns.pending-0042.json` still exists; DECISIONS 2026-11-25 says «0042 NOT applied, a small PR folds the pending file after Bora's 'yükleme tamam'», and no later DECISIONS line says it was applied (EVIDENCE: `grep -n 0042 docs/DECISIONS.md`, last mention line 352). Either 0042 was applied and the follow-up PR was never made, or it was not applied. Why it matters (ESTIMATE): if 0042 is not applied, the first `db push` would apply 0042 AND 0043 in one go. Settle: SQL A in §6 (read-only) and the dry-run list.
- **Guards inside the SQL stop safely.** 0043 and 0044 begin with an exact-definition guard (md5 of `accept_invitation`, `apply_one`, `apply_ops`); if production differs they raise and change nothing. EVIDENCE: `0043_archive_revokes.sql:6` (`md5 ... 6102d75af23bc67542cdf93d373439e4`), `0044_ev38_row_version.sql:11-12` (`895aade3...`, `8b7dd9b5...`), and `supabase/tests/ev38_guard.sh` (passes in my chain run).
- **The five PRs and the sync chain on current main.** Merge-tree results (EVIDENCE: `git merge-tree --write-tree --name-only origin/main <head>`):

| PR | head | behind main | merges with main |
|---|---|---|---|
| #922 | `bdfca832` | 255 | clean |
| #973 | `a887b9d2` | 254 | clean (against main alone) |
| #975 | `19ff4d2d` | 255 | CONFLICT `app/src/sync/engine.ts` |
| #979 | `7956060e` | 255 | CONFLICT `engine.ts`, `app/src/ui/Rejected.tsx` (inherited from #975 and main) |
| #1085 | `367da5bc` | 151 | CONFLICT `app/src/orders/store.ts`, `docs/DECISIONS.md` |

  #922 then #973: CONFLICT in `supabase/tests/ev38.sh` and `supabase/tests/run.sh` (EVIDENCE: `git merge --no-ff origin/pr-973` onto main+#922). Both are mechanical: `KNOWN_RED=""` with #973's longer `ALL`, and keep all four test lines in `run.sh`. I resolved them in a throwaway worktree and the full suite is green (§3.2, §3.3).

## 3. Per PR

### 3.1 #922 hata-63, migration 0043: archiving a worker must end her access

**What it fixes (one sentence).** When the owner archives a worker in the app, the server never switched her account off (`farm_members.active` stayed true), so the ex-worker could still read the farm's parcels, plantings, notes and open spray jobs and could complete a spray job still assigned to her, which writes a row into the append-only spray ledger (the legal record).
- EVIDENCE of the bug: on main's migrations, #922's own test with only its «0043 exists» guard line removed fails with `(0043 a) an archived worker still reads parcels` (worktree = main + `git checkout origin/pr-922 -- supabase/tests`, `bash supabase/tests/run.sh plain`; with the guard line left in it stops earlier at `(0043) the archive trigger function does not exist`).
- Severity: HIGH for confidentiality and ledger integrity, but bounded: it needs an ex-worker who still has the app and the login (ESTIMATE). How many exist in production: UNKNOWN (settle: RUNBOOK §18 and §17 read-only SQL, Bora).
- Who sees/loses what: an ex-worker sees the owner's farm data and could add a spray record; nothing is lost.

**Touches.** `supabase/migrations/0043_archive_revokes.sql` (74 lines), `supabase/tests/m23_archive_revokes.sql`, `m24_archive_hardening.sql` (231), `m24_concurrency.sh`, `ev38.sh` (1 line), `run.sh` (3 lines). 449 changed lines, pr-size 450 (EVIDENCE: `gh api pulls/922/files`). It adds a column (`farm_members.closed_by_roster`), 3 triggers, 2 definer functions, replaces `accept_invitation`, and runs a one-time backfill that closes already-archived workers at apply time (function `close_archived_roster_access`, `0043:40`).

**Base / applies on main.** 255 behind, 16 ahead, merge-base `b89eaec3`; no change to `supabase/**` on main since the merge-base (EVIDENCE: `git diff --stat <mb> origin/main -- supabase`, only `.github/` and `scripts/` differ). Clean merge. After the merge, my run of the full suite is green: `run.sh plain` exit 0 and `run.sh supabase` exit 0, `m23` and `m24` OK, `m24 concurrency OK`, `restore OK (475 rows)`; main alone is also green with 430 rows (EVIDENCE: logs `op1-main-plain.log`, `op1-922-plain.log`, `op1-922-supabase.log` in the session scratchpad; not durable).

**CI on head `bdfca832`** (EVIDENCE: `gh api commits/<sha>/check-runs`): changes, check, e2e 1/3, 2/3, 3/3, pr-size, sql, static, Workers Builds: all `success`. This CI ran against a merge with main of 2 Dec; main has moved by 255 commits since, but main's `supabase/**` did not change and my local run on the current merge is green (see above).

**Review state.** Bekçi ONAY on SHA `bdfca832` = head (comment 2026-12-02T13:40:30Z, «MUST: none»). Codex bot «Didn't find any major issues» on `bdfca832` (comment 13:39:20Z). Bora's rule (no MUST open + Codex «no major issues» on the LAST commit) is met. Open items: bekçi SHOULD (permanent test for the lock order, §5 G1) and a NIT; 4 Codex inline threads are still flagged «unresolved» by GitHub though each has a reply naming the fixing SHA (EVIDENCE: `pulls/922/ccr/review_threads`). UNKNOWN: whether branch protection requires resolved threads (settle: Bora tries the merge button; it is shown as `clean`).

**Tests.** SQL with real `authenticated` owner and worker roles (`set role authenticated; set test.uid = ...`, EVIDENCE: `m23_archive_revokes.sql:23-28`), checks `m23` (a-d) and `m24` S-01..S-08, plus a 4-case concurrency script. Red on main: yes (see above). Green on PR: yes (above). e2e/unit: none needed, SQL only. The phone half (#988/hata-93) is merged and dormant until 0043 is applied (EVIDENCE: DECISIONS 2026-12-02, hata-93 line).

**Missing tests:** G1, G2, G3, G4 in §5.

**Rollback.** In the PR body: a new file (the body says `0044_*.sql`, which is now taken; it must be 0045 or higher), tested in m24 S-08 inside a rolled-back transaction. It does NOT re-open memberships the archive closed (EVIDENCE: PR body, «Membership states do NOT come back automatically»). Before a rollback Bora restores the worker in the app («Επαναφορά»), or sends a new invitation.

**Side effect to tell Bora.** After 0043, a phone whose worker was archived finds its writes refused (42501) and shows the «Δεν έχετε πλέον πρόσβαση» screen from #988; the three Greek sentences of that screen «await Bora's approval» (EVIDENCE: DECISIONS 2026-12-02, hata-93 line). UNKNOWN: whether Bora approved them (settle: ask).

### 3.2 #973 ev-38 B, migration 0044: refuse a write based on an old version of the row

**What it fixes.** If two phones edit the same record while offline (field, planting, crop, product, roster worker, …), the phone that syncs second silently erases the first phone's change and both are told «applied»; 0044 makes the server refuse the second write (error 40001, nothing written, the first change is kept) when the phone says which version it saw.
- EVIDENCE of the bug: with main's migrations and #973's test file, 8 scenarios fail (`D-01 D-02 D-03 D-03w D-08 D-09 D-11 D-11w`), e.g. `EV38-FAIL D-01 a change was lost silently: [order 1: B's area lost, B told «applied»]` (worktree = main + `git checkout origin/pr-973 -- supabase/tests`, `run.sh plain`, exit 1).
- Severity: MEDIUM-HIGH, silent data loss of an owner edit (a rename, an area, an archive undone). Confined to mutable tables; spray, harvest, stock, observations are append-only and not exposed (EVIDENCE: design note `docs/plan/ev-38-conflict.md`, «Already safe by construction»). How often it happened in production: UNKNOWN; no read-only query can tell a silent overwrite apart (the before-values sit in `parcels/plantings.edits` and `audit_log.old_row`, owner-readable). Phase 1 has one owner and few workers, so concurrent edits are rare (ESTIMATE).
- Important limit: until the phone half (#975) ships, 0044 protects nothing; phones that send no `base` still overwrite (test D-10 pins this on purpose). EVIDENCE: design note «Known limits», 0044 header item 3.

**Touches.** `supabase/migrations/0044_ev38_row_version.sql` (123), `docs/plan/ev-38-conflict.md`, tests `ev38_two_devices.sql`, `ev38_concurrency.sh`, `ev38_guard.sh`, `ev38_legacy_hash.sh/.sql`, `ev38.sh`, `run.sh`. Replaces `apply_one` and `apply_ops` (the push path of EVERY synced write), adds `applied_ops.seq` (nullable) and the definer helper `private.note_op_seq`. 431 added / 19 deleted.

**Base / applies.** 254 behind, 12 ahead, merge-base `1b7f8ed1`. Clean against main alone. Against main + #922: two mechanical conflicts (`ev38.sh`, `run.sh`, §2). After my resolution: `run.sh plain` exit 0 and `run.sh supabase` exit 0, `ev38 OK (known red: none)`, `ev38 concurrency OK`, `ev38 legacy hash OK`, `ev38 guard OK`, `restore OK (475 rows)` (EVIDENCE: logs `op1-922+973-plain.log`, `op1-922+973-supabase.log`, `op1-chain-plain2.log`). #973 alone on main: also green, 430 rows (`op1-973-plain.log`).

**CI on head `a887b9d2`:** the same 9 check-runs, all `success` (EVIDENCE: check-runs API).

**Review.** Bekçi ONAY on `a887b9d2` = head (13:01:19Z, «MUST: none»), Codex «no major issues» on `a887b9d2` (13:03:40Z). The bekçi said: «onto #922 there is the expected `supabase/tests/run.sh` conflict». Once the conflict is resolved the head SHA changes, so bekçi and Codex must look at the new last commit again (Bora's rule applies to the LAST commit; the durum.json entry for ev-38 says the same).

**Tests.** 12 scenarios `D-01..D-11w` in `ev38_two_devices.sql` with real `authenticated` owner and worker roles (D-06, D-11w use the worker), two real connections in `ev38_concurrency.sh`, a legacy-hash upgrade test, an exact-definition guard test. Red on main, green on PR (above).

**Missing tests:** G5, G6, G7 in §5.

**Rollback.** PR body and file header: a new file re-creating `apply_one` as in 0012 and `apply_ops` as in 0010 (both with `search_path = public, private`), then dropping `private.note_op_seq(uuid, bigint)` and `applied_ops.seq`. ESTIMATE: if hata-90's migration has been applied after 0044, this rollback must re-create hata-90's `apply_one`, not 0012's, or it silently brings the worker-observation bug back; roll back in reverse order.

### 3.3 #975 ev-38 C, phone side: send the row version

**What it fixes.** The phone remembers which version of each record it last saw, sends it as `base`, and shows a refusal («changed on another phone») in plain words instead of a green «sent»; without it the server's new check from #973 never fires. If the server's answer to a lost reply carries no version, the phone marks the version unknown (`-1`) so its next edit is refused rather than sent unchecked.
- EVIDENCE the two halves depend on each other: #975's real-PostgreSQL test run against a database WITHOUT 0044 fails 6 of its tests (`D-01 ×2, D-02, D-03, PROBE2, legacy`), e.g. `expected { sent: 1, rejected: 0 } to deeply equal { sent: 0, rejected: 1 }`; against 0001-0044 all pass (28 passed in the run of `ev38-row-version.test.ts` + `ev38-two-phones-pg.test.ts` with `ALONI_PG=op1_pg0044`).
- Severity: same data-loss as #973 (the fix is inert without it). No security impact.

**Touches.** `app/src/sync/engine.ts`, `repo/sync-apply.ts`, `repo/index.ts`, `sync/marks.ts`, `sync/rejection.ts`, `repo/backup.ts`, `db/schema.ts` (one optional `base?` field; NO Dexie `.version(` bump, so reverting the app is safe for installed phones, EVIDENCE: diff shows no `version(` line), i18n el/tr/en (5 lines each), two unit tests, `supabase/tests/ev38_phone_base.sql`, `supabase/tests/run.sh` (1 line). Because it contains `supabase/tests/**`, Bora merges it (rule from the 2 Dec slip).

**Base / applies.** 255 behind, 6 ahead. CONFLICT in `app/src/sync/engine.ts`: main added the transient-retry set `again` and `stopIfShutOut` (hata-93 and later) in exactly the block #975 changes. Hand resolution (keep both) typechecks (`npm run typecheck` exit 0). **A second, semantic problem:** main's test `app/tests/unit/offline-d05-acceptance.test.ts` (added by #987 after #975's base) FAILS on the resolved tree, 3 runs out of 3: `AssertionError: expected [ null ] to deeply equal [ { x: '1', s: 2, g: 'g1', … } ]` at line 127. Cause (ESTIMATE, from the diff): `pull()` starts from `null` while `needsFullPull` is true, and `markFullPullDone` only runs when the last page arrives, so a pull killed mid-way resumes from the beginning instead of from the last complete page's cursor, which test D-05 forbids. Main alone passes that test (1891/1891, `op1-main-vitest-full.log`). Full suite on the resolved tree: 1910 passed, 1 failed, 8 skipped (`op1-975-vitest-full.log`). So the bekçi's ONAY is stale: it was given on a base that did not have #987. Settle: the developer decides whether the full pull keeps its own cursor (test stays) or the test is changed by decision; either way a fresh review.

**CI on head `19ff4d2d`:** all 9 `success`. Stale relative to main (above). The 8 skipped tests in my run are `ev38-two-phones-pg.test.ts` (`describe.skipIf(!ALONI_PG)`). `grep -rn ALONI_PG .github app/tests supabase/tests` finds the variable only inside that test file: **CI never runs it** (EVIDENCE), so the only test that runs real phone code against real PostgreSQL with 0044 is manual (G8).

**Review.** Bekçi ONAY on `19ff4d2d` = head, «MUST: none, SHOULD: none». Codex: no receipt on any commit of this PR (EVIDENCE: no `chatgpt-codex-connector` comment or review in `issues/975/comments` and `pulls/975/reviews`). UNKNOWN whether Codex was ever requested here (settle: a comment `@codex review` after the refresh). Since #975 contains `supabase/tests/**`, treat it like a SQL PR for the Codex rule (ESTIMATE; Bora's rule text says «a SQL PR»).

**Tests.** Unit: `ev38-row-version.test.ts`, `ev38-two-phones-pg.test.ts` (skipped in CI). SQL: `ev38_phone_base.sql` runs the exact phone payload through `apply_ops` as an owner on both a server with and without 0044: `EV38C-PASS (apply_one has the 0044 check: t)` on 0001-0044 and `...: f` on main alone (EVIDENCE: run in worktrees). e2e: none in this PR.

**Rollback.** Revert the merge. Queued ops that carry `base` are sent without it by older code (older `toWire` omits it): unprotected, not broken. The `rv:` settings keys are device-only, left behind harmlessly (EVIDENCE: `backup.ts` diff adds the prefix to `isDeviceOnlyKey`).

### 3.4 #979 ev-38 C, stacked on #975: show what was typed after a conflict

**What it fixes.** After a conflict refusal the sheet shows the user's own refused values («Αυτό που είχατε γράψει», each field with its existing form label, Greek decimal commas, doses never rounded) so the user can redo the edit; before it said only «stays on the phone». It is a usability layer on top of #975; no data or security risk by itself.

**Touches.** `app/src/sync/conflict-typed.ts`, `ui/ConflictTyped.tsx`, `ConflictTypedLazy.tsx`, `ui/RefusedSheet.tsx`, `ui/Rejected.tsx`, `sync/rejection.ts`, i18n el/tr/en, a unit test, `e2e/live-sync-marks.spec.ts` (+50). 242 added.

**Base / applies.** Base branch is #975's branch (`1202-ev-38-phone-base`), so GitHub shows it `clean` against that. Merged on top of the hand-resolved #975 tree it has one more conflict: the import block of `Rejected.tsx` (main added `SaveFailed`, `useSubmit`; #979 added `isConflict`, `ConflictTyped`). Resolved by keeping all four imports; `npm run typecheck` exit 0; `ev38-conflict-typed`, `ev38-row-version`, `ev38-two-phones-pg` 38 passed. Full suite on the resolved stack: 1927 passed, 2 failed: the D-05 failure inherited from #975, and `loads-farm-switch` timing out at 5 s while three suites ran at once; it passes alone on this tree, on #1085's tree and on main (3 of 3) so it is a load flake, not caused by #979 (ESTIMATE, EVIDENCE of the isolated passes).

**CI on `7956060e`:** all 9 `success` (stale base). **Review:** bekçi ONAY on `7956060e` = head, MUST none, SHOULD none; NIT: tables without a field mapping (jobs, orders) show only the why/fix text. Codex: none (same UNKNOWN as #975). **Glossary:** the phrase «Αυτό που είχατε γράψει» is awaiting a glossary entry (EVIDENCE: durum.json ev-38 `not`; rule 5 of `kurallar.md` forbids inventing terms): needs Bora's yes (U5).

**Order.** Only after #975 is merged (it contains #975's commits). **Rollback:** revert; no schema or SQL.

### 3.5 #1085 hata-143h: a customer order's crates are counted once

**What it fixes.** On a phone that is not yet on the server, adding an order sums crates into a stored order file; if the read-back after a successful write fails the form says «not saved» and the second tap adds the same crates a second time (and a stale list could even write 3 over a stored 12). The crate count is the quantity Bora loads for the customer.
- EVIDENCE the bug is on main today: `app/src/ui/Customers.tsx:134-136` on main still builds `addCustomerOrder(orders, map, ...)` from the screen's copy and then calls `onSaved(...)`, which does `saveOrders` then `reload()`; a failure after the write leaves the form in the «not saved» state. The PR replaces this with `addLocalOrder`/`changeLocalOrder` (read and write in one Dexie transaction, `store.ts`), per the diff.
- Severity: MEDIUM, phone-local, visible (a wrong crate number), no security impact. It is not a server write path: nothing in production data changes.

**Touches.** `app/src/orders/store.ts` (+20), `app/src/ui/Customers.tsx`, `tests/e2e/helpers/refuse-read.ts` (new), `tests/e2e/write-refused-orders-once.spec.ts` (6 tests), `docs/DECISIONS.md`. No `supabase/**`, no unit tests.

**Base / applies.** 151 behind, 5 ahead, merge-base `d9e6d152`. Two conflicts: `store.ts` (main's hata-143i made `saveOrders` a transaction; keep main's `saveOrders` and the PR's new functions) and `DECISIONS.md` (two appended lines, keep both). After my resolution: `npm run typecheck` exit 0, `eslint` on the two files exit 0, full unit suite 1890 passed, 1 failed = the same load flake `loads-farm-switch` (passes alone, twice). Files also touched by other open PRs: `Customers.tsx` in #1195 (ar-6a) and #1107 (q-2s); textual overlap only, not tested (ESTIMATE: conflicts when the second of them merges).

**CI on head `367da5bc`:** `check` and `e2e (shard 3/3)` FAILED, all others success (EVIDENCE: check-run ids 144971605581, 144964161423). The failing test is the PR's own `write-refused-orders-once.spec.ts:109` in WebKit, first attempt, `retries: 0`, at line 102 `orders-list-failed` not visible in 10 s. Not run by me: Playwright browsers are not installed here (`ls ~/.cache/ms-playwright` empty), so no e2e of any PR was run locally (UNKNOWN for e2e behaviour, settle: CI or Bora's phone).

**Review.** Bekçi RED on head (third RED: `f6df5c9`, `0140332`, `367da5b`); the last ONAY was on `5551526`, which is not the head (the head is a main-only merge on top, `app/` diff 0 lines per the bekçi). Under AJAN-KIMLIGI the run stopped and Bora was told; the item in durum.json is `bora-bekliyor` with two options. Codex: none. Open MUST: none by the bekçi text, but CI red is a merge blocker (ANAYASA madde 1).

**Cause of the red (ESTIMATE, same as the bekçi's guess).** `refuse-read.ts` refuses reads after counting `skip: 1` reads of the key prefix `klouves_orders:` since the spec was armed; any other mounted screen that reads that key between arming and the write consumes the skip, and then the read INSIDE the write is refused. A deterministic alternative (ESTIMATE): count only reads outside a `readwrite` transaction (`this.transaction.mode`), so the read inside the write is never refused and the number of other reads no longer matters. Settle: 10 repeats in WebKit CI.

**Rollback.** Revert; no schema change. **Independent** of the SQL chain.

## 4. The safe order

Rules behind it: one SQL PR at a time (Bora, «birer birer»); migration files apply in filename order; a PR that merges on main with an unapplied file ahead of it makes the next `db push` apply both, so every step ends with «applied and verified» before the next merge (ESTIMATE for the out-of-order behaviour of CLI 2.122.1, EVIDENCE for «applies everything pending» from the workflow header); the sağ kol and the team never merge `supabase/**` and never apply.

**No down scripts exist.** The repo has no «down» migration for any of these. #922's undo is a NEW file (0045 or higher) described in its PR body and tested only inside `m24` S-08 in a rolled-back transaction. #973's undo exists only as text in the file header and PR body and is untested. So the last column of the table below is not a button: it says what Bora does, what the team must write and test FIRST, and what does NOT come back by itself. Step 1 side effect: archiving a worker, and 0043's apply-time backfill for people already archived, takes their planned jobs off them (`jobs.assigned_to` cleared, `worker_id` kept, `updated_at` touched), as RUNBOOK §18 says. That cannot be undone automatically; a rollback does not hand the jobs back.

**Numbers are proposals.** 0045 and 0046 are proposals only: other queued SQL items (hata-136, hata-160, ar-1d, tp-11, tp-12, tp-21) may take numbers first. Each SQL PR takes the next number after the last APPLIED one, one SQL PR at a time.

| Step | What | Must be true before | Who | Verified by | If it goes wrong (NO down scripts exist) |
|---|---|---|---|---|---|
| 0 | Read-only pre-flight, nothing changes | nothing | Bora runs SQL A, RUNBOOK §18 and §17 (below), sends the numbers (not names) | SQL A returns the expected state; §18 lists only people who really left | n/a |
| 1 | **#922 (0043)**: merge, dry-run, apply | step 0 done and sane; a Supabase backup exists; the merge commit of main is green (`check`, `sql`, Workers Builds) | Bora | SQL B after apply: 3 triggers, function present, `memberships_closed_by_archive` equals the §18 list size, §18 now returns 0 rows; workflow `verify_applied` green | Bora does nothing alone. The team must first write and test a NEW file (≥ 0045; sketch in the PR body). NOT coming back: re-opened memberships, and the planned jobs taken off archived workers (`assigned_to` cleared) |
| 2 | **#973 (0044)**: refresh branch (resolve `ev38.sh`/`run.sh`), new bekçi + Codex on the LAST commit, merge, dry-run, apply | step 1 applied and verified; no other SQL PR open (turn #973 into a draft until then) | developer refreshes; Bora merges and applies | SQL C: `apply_one` contains `conflict:`, `applied_ops.seq` exists, `note_op_seq` exists; `verify_applied` green. Nothing visible changes on phones | The team must first write and test a NEW file (header text only, untested today) re-creating `apply_one` (0012) and `apply_ops` (0010). Until then phones keep working without the check |
| 3 | **#975**: refresh (resolve `engine.ts`, settle D-05, resolve `run.sh`), add a CI step that runs the PG-backed phone test (G8), Codex requested, bekçi on the new head; then merge | step 2 applied and verified (0044 live); all CI green on the refreshed head | developer; Bora merges (contains `supabase/tests`) | after the app deploy: two phones edit one parcel offline, the second shows the red «changed on another phone» line, first change kept (Bora's iPhone test, to be written by the sağ kol) | revert merge; no Dexie schema change |
| 4 | **#979** | step 3 merged | developer; glossary yes from Bora (U5) | e2e `live-sync-marks` green; Bora sees «Αυτό που είχατε γράψει» after a conflict | revert merge |
| 5 | hata-94 sentence on the archive notice | step 1 applied | developer | read the notice on a phone | revert |
| A | **#1085** (parallel track, app only) | Bora decides: option 1 (harden only the test helper, ≥ 10 WebKit repeats) or option 2 (close the PR). CI green on the final head, bekçi ONAY on the head | developer; Bora merges | `write-refused-orders-once` 10/10 in WebKit | revert |
| 6 | hata-90 → 0045 PROPOSED (and its red test from branch `1203-hata-90-observation-red`), then hata-126, then ev-46 → 0046 PROPOSED | steps 1-2 applied; the migration is derived from 0044's `apply_one` and its guard uses 0044's new md5 | developer; Bora merges and applies, one at a time | each has its own SQL C-style check | each its own |

Why this order. #922 is first because it closes the only hole that exposes data and the ledger today, it is review-complete on its head, it merges with main cleanly and my local full-suite run on the merge is green (EVIDENCE §3.1). #973 second because its file needs a refresh anyway and it must come after the lower number. #975/#979 last because they need 0044 live and they are the only ones with real rework. #1085 is independent; it can move in parallel only because it contains no SQL.

Explicitly NOT recommended: merging #973 before #922 is applied (two files pending on one push), merging #975 before 0044 is verified (its own test shows the protection does not exist without 0044, §3.3), applying anything on the strength of a green pre-check alone (CLAUDE.md «Production rules»).

### Exact steps for Bora (the sağ kol will translate; each step ends with «send me X»)

For **each** SQL step (1 and 2):
1. In the Supabase dashboard make a backup you can restore (RUNBOOK §10.1; I do not know your plan's backup feature: U6).
2. Open Supabase → SQL Editor and run the read-only queries listed for that step in §6. They only `select`. Send the numbers; do not send names.
3. If the numbers are not the expected ones, STOP and send them.
4. On GitHub merge the PR (only after the sağ kol says: «last commit: CI green, bekçi ONAY, Codex no major issue»).
5. Wait for main's own CI on the merge commit to turn green (the workflow checks this itself and refuses otherwise).
6. GitHub → Actions → «Supabase migrate (manual)» → Run workflow on `main`, mode = dry-run. Approve the environment `supabase-production`. In the log the list «Would push these migrations» must contain exactly ONE file (0043, later 0044). If it lists anything else (for example 0042 too), STOP and send the log (without secrets).
7. Run again with mode = apply and confirm = APPLY, approve the environment.
8. The last workflow step `verify_applied` must be green. Run the «after» SQL for that step (§6) and send the result.
9. Only then tell the sağ kol «yükleme tamam» so the next PR may be prepared. Never run a SQL file by hand; never apply anything from the dashboard.

## 5. Regression-test gap table (tests to write; none are written in this PR)

All SQL tests use the existing harness (`supabase/tests`, real `authenticated` role, `set test.uid`), written red first and not edited into an applied migration. Each is a small separate PR; those that touch `supabase/**` are Bora's to merge.

| # | PR | Scenario | Role(s) | Expected result | Why / label |
|---|---|---|---|---|---|
| G1 | #922 | Owner's archive of worker W holds the roster-row lock for 3 s; the invitee accepts at +1 s (scenario A of the bekçi's manual proof, lock order workers → invitation → farm_members) | owner (authenticated) + invitee (authenticated) | accept answers `there is no open invitation` (no_data_found), W archived, no active membership, NO deadlock error 40P01 | bekçi SHOULD on 304465f→bdfca83: proven only by a manual script in the PR body, not a permanent test. EVIDENCE: bekçi comment 13:40:30Z |
| G2 | #922 | Table sweep: for an archived worker, EVERY table that has a worker-readable policy (generated from `pg_policies`, not hand-listed) returns 0 rows and `pull()` returns 0 rows; plus job photos: `storage.objects` `photos_select` and `photos_insert` refuse her for a job assigned to her | archived worker (authenticated) | 0 rows everywhere, upload refused | m24 S-04 hand-lists 7 tables; `media` and storage objects appear nowhere in m23/m24 (EVIDENCE: `grep -c media` = 0). ESTIMATE that they are closed (they use `has_role`, `0028:31-41`); UNKNOWN until tested |
| G3 | #922 | The RUNBOOK §17 case: an active worker membership whose `workers.user_id` is null and whose roster row is archived (account cannot be found from the roster) | owner + that worker | pin today's behaviour: access stays open, so the later repair migration has a red test (target: closed via `invitations.accepted_by`) | 0043 says it cannot close these («hesabı bulamaz», RUNBOOK §17). Whether any exist: UNKNOWN (§17 SQL) |
| G4 | #922 | Real phone code against real 0043: worker phone has queued ops, owner archives, worker pushes | worker (authenticated), phone engine | op answered rejected 42501, phone confirms by reading its own `farm_members` row (policy `members_self`), stops sync, keeps the pending ops, shows the no-access screen | #988 is tested with a mocked server only (ESTIMATE from DECISIONS wording); needs the same `ALONI_PG` mechanism as G8 |
| G5 | #973 | Stale `base` on an update of a row a WORKER may update through `apply_ops` (which tables: UNKNOWN; list them with `select ... from pg_policies where cmd in ('UPDATE','ALL')` showing worker access) | worker (authenticated) | stale base → rejected 40001, nothing written; current base → applied and `seq` returned | only D-06/D-11w use the worker; D-01..D-03w use the owner (EVIDENCE: `ev38_two_devices.sql` headers) |
| G6 | #973 | After `bump_sync_generation()` (in-place restore) a phone edits with its old base, then pulls and edits again | owner | first edit 40001; after a full pull the next edit is applied | design note says so; `grep -c bump_sync_generation` in the two ev38 SQL files = 0 (EVIDENCE) |
| G7 | #973 | A worker completes a spray job through the RPC `complete_spray_job` (moves `jobs` version); the owner's stale phone then edits the same job | worker + owner | owner's edit refused 40001, job and spray row intact | design note says server-side changes also move the version; no test; bekçi NIT on #975 mentions an RPC changing a `jobs` version |
| G8 | #975 | The two-real-phones-against-real-PostgreSQL test runs in CI: a step that builds the plain database (as `run.sh` does) and runs `ALONI_PG=... npx vitest run tests/unit/ev38-two-phones-pg.test.ts` | owner (test uses `OWNER`) | 28 tests pass with 0044, and a negative control fails without it | `ALONI_PG` is set nowhere in `.github` (EVIDENCE); 8 tests skipped in my full run; without it nothing proves phone + 0044 together |
| G9 | #975 | Resume a pull killed mid-way while a full pull is pending: the next pull continues from the last complete page's cursor, not from null | phone engine | `asked` equals `[page1.cursor]` (main's D-05) and every row exists once | EVIDENCE: fails 3/3 on main+#975 (`op1-975` runs), passes on main |
| G10 | #975 | Phone with an op queued BEFORE the update (no `base`) when 0044 is already live | owner | the legacy path is applied (D-10 pinned) and the next edit after the answer carries a base | covered on the SQL side by D-10 and the `legacy` test; the phone side only in the skipped PG test |
| G11 | #979 | A conflict on a table with no field mapping (jobs, orders): the sheet tells which record and the user can see what was typed, or the NIT is accepted by decision | phone UI (el, tr, en) | per Bora's decision | bekçi NIT; today only why/fix text, the user re-types. UNKNOWN what Bora wants (U5) |
| G12 | #1085 | Screen copy differs from storage before a correction (the second defence line of `changeLocalOrder`) | phone UI | correction acts on the stored line, test goes red if the code uses the screen copy | bekçi SHOULD 4: mutation stayed green; EVIDENCE: bekçi comment 09:51:14Z |
| G13 | #1085 | The read-refusal helper must not depend on how many other reads happen (read-only transaction aware) | WebKit e2e, retries 0, ≥ 10 repeats | 10/10 | the PR's own test is the third RED (§3.5); ESTIMATE on the mechanism |
| G14 | hata-90/ev-46 | After 0044: worker's observation applied (hata-90), and with ev-46 a worker re-sending her own op still gets `duplicate` + `seq` while seeing only her own `applied_ops` rows | worker (authenticated) | applied / duplicate with seq | ESTIMATE: `apply_ops` does `insert ... on conflict (op_id) do nothing` on `applied_ops` as the caller (0010:143); the same «ON CONFLICT needs SELECT» mechanism that broke observations (hata-90) can break duplicates once ev-46 narrows the SELECT policy |

Existing tests worth keeping in the list of «present»: SQL `m23`, `m24`, `ev38_two_devices` (D-01..D-11w), `ev38_legacy_hash`, `ev38_guard`, `ev38_concurrency`, `ev38_phone_base`; unit `ev38-row-version`, `ev38-two-phones-pg` (skipped in CI), `ev38-conflict-typed`; e2e `live-sync-marks` (#979), `write-refused-orders-once` (#1085, red). hata-90's red test `supabase/tests/hata90_worker_observation.sql` is still red on main+0043+0044: `(hata-90) a WORKER's observation was not applied: {"code": "42501" ...}` (EVIDENCE: run against the plain database of the 0043+0044 chain), so it does not depend on #922/#973 functionally but the fix must be written from 0044's `apply_one`.

## 6. Read-only SQL for Bora (I did not run any of it; each is a single `select`)

**SQL A: before step 1 (what exactly is in production).** Expected before 0043: `last_recorded` is `0042` (or `0041` if 0042 is not applied: see U1), `apply_one_md5 = 895aade3be9d5c2302d69eb0c3fb1ab2`, `apply_ops_md5 = 8b7dd9b50a0012f36801b0b7e2035a65`, `accept_invitation_md5 = 6102d75af23bc67542cdf93d373439e4`, both `m00xx_column` false, `field_cuts_exists` true only if 0042 is applied.
```sql
select (select max(version) from supabase_migrations.schema_migrations) as last_recorded,
       (select count(*) from supabase_migrations.schema_migrations) as recorded_count,
       (select md5(prosrc) from pg_proc where oid = to_regprocedure('public.apply_one(jsonb)')) as apply_one_md5,
       (select md5(prosrc) from pg_proc where oid = to_regprocedure('public.apply_ops(jsonb)')) as apply_ops_md5,
       (select md5(prosrc) from pg_proc where oid = to_regprocedure('public.accept_invitation()')) as accept_invitation_md5,
       exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'farm_members' and column_name = 'closed_by_roster') as m0043_column,
       exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'applied_ops' and column_name = 'seq') as m0044_column,
       to_regclass('public.field_cuts') is not null as field_cuts_exists;
```
If any md5 differs, do NOT start: the migration would stop by itself (its guard), and the sağ kol needs the values. UNKNOWN whether the history table stores `0042` or a longer version string (settle: the first row).

**RUNBOOK §18 and §17** (already in the repo, read-only; run them before step 1): §18 lists the workers whose access 0043 will close; if someone still works, do not start. §17 counts workers whose account link is missing (the G3 case).

**SQL B: after step 1.** Expected: `trigger_function` true, `triggers = 3`; `memberships_closed_by_archive` equals the number of DISTINCT ACCOUNTS in the §18 list (not its row count); and re-running §18 returns no rows.
```sql
select to_regprocedure('private.workers_access_follow()') is not null as trigger_function,
       (select count(*) from pg_trigger where tgrelid = 'public.workers'::regclass and not tgisinternal
          and tgname in ('workers_access_follow', 'workers_archive_guard', 'workers_keep_user_id')) as triggers,
       (select count(*) from public.farm_members where closed_by_roster is not null) as memberships_closed_by_archive;
```

**SQL C: after step 2.** Expected: all three true.
```sql
select (select prosrc like '%conflict:%' from pg_proc where oid = to_regprocedure('public.apply_one(jsonb)')) as apply_one_has_check,
       exists (select 1 from information_schema.columns where table_schema = 'public' and table_name = 'applied_ops' and column_name = 'seq') as seq_column,
       to_regprocedure('private.note_op_seq(uuid,bigint)') is not null as helper_present;
```
(The `prosrc like` form is the one #973's PR body gives Bora.)

No production check can see #1085 (phone-local data) or measure past ev-38 overwrites (U3).

## 7. UNKNOWN list (what would settle each; the ones marked B need Bora)

| # | Unknown | Settle by |
|---|---|---|
| U1 (B) | Is 0042 applied in production? Repo says «not recorded as applied» (readiness.ts still `0041`, pending-0042 file still present); the task text says applied. | SQL A and the dry-run list |
| U2 (B) | How many ex-workers still have access (the real size of the #922 hole) and whether any worker accounts have a broken link (`live_roster_row = false`). | RUNBOOK §18 and §17 |
| U3 | How often silent overwrites already happened (ev-38). | Not measurable read-only; only `audit_log.old_row` / `edits` by hand; do not promise |
| U4 | Whether Codex was ever asked about #975, #979, #1085 (no receipt exists). | `@codex review` on each refreshed head |
| U5 (B) | Glossary yes for «Αυτό που είχατε γράψει»; the three Greek sentences of the no-access screen (#988); what to do for tables without a field mapping (G11). | Bora's answer |
| U6 (B) | Whether the Supabase plan has a restorable backup / point-in-time recovery, and the production Postgres major version (my tests ran on 16). | Supabase dashboard, Database, Backups and Infrastructure |
| U7 | Whether a merge to main triggers an automatic production deploy of the web app (Workers Builds check names a `production` target). If yes, merging #975/#979/#1085 is itself the publish action (ANAYASA madde 1: Bora's decision). | Bora confirms how the Cloudflare project is set |
| U8 | Branch protection: does it require resolved review threads (#922 has 4 flagged «unresolved» though answered)? | The merge button state |
| U9 | e2e behaviour of #979 and #1085 locally: no e2e was run in this analysis (no browsers found in the default cache). Chromium is available here via PW_BROWSER/PW_CHROMIUM_PATH, so the #1085 spec can be narrowed locally (WebKit only in CI). | CI WebKit, repeated ≥ 10 times for the #1085 spec |
| U10 | Whether the `m18_job_board.sql:90` flaky SQL test (item q-2b, `bora-bekliyor`) can turn a SQL PR's CI red for no reason. In my three plain runs it passed every time. | q-2b's own fix; re-run the job if red |
| U11 | Out-of-order behaviour of the pinned CLI 2.122.1 if 0044 were ever merged before 0043 is applied. | Avoid the situation (the order above does) |

## 8. How I ran things (to repeat)

- `git fetch origin pull/<n>/head:refs/remotes/origin/pr-<n>`; `git merge-tree --write-tree --name-only origin/main <head>`; throwaway worktrees `op1-tmp-*` under `.claude/worktrees/` (merges committed only locally, never pushed).
- Database: `initdb` + `pg_ctl` as user `postgres`, data dir `/var/tmp/op1-pg/data`, `-p 54399 -c listen_addresses=127.0.0.1`; `PGHOST=127.0.0.1 PGPORT=54399 PGUSER=postgres bash supabase/tests/run.sh plain|supabase` (about 40 s).
- Red proof of #922: main worktree + `git checkout origin/pr-922 -- supabase/tests` (guard line removed for the second run). Red proof of #973: same with `origin/pr-973`. #975: `ALONI_PG=<db> npx vitest run tests/unit/ev38-two-phones-pg.test.ts` against a 0001-0044 database (green) and against a 0001-0042 database (6 red).
- `npm ci`, `npm run typecheck`, `npx vitest run`, `npx eslint <files>`.
- Logs lived in the session scratchpad (`op1-*.log`); they are not part of the repository.

Not run: any e2e (no browsers), anything against production, CI itself (I read its results).
