# Success scoreboard (op-8), baseline 2026-12-10

Bora, 10 Dec: «Başarıyı PR sayısıyla değil, işlem süresi, dokunma sayısı, doğru kayıt oranı, veri bütünlüğü ve çiftçinin azalan iş yüküyle ölç.» Goal sentence: the farmer opens the app and knows what to do without reading. Turkish one-pager for Bora: `SKOR.md`. Plan and human rounds: `PLAN.md`, `OLCUM.md` (tp-9).

**No number here is a target.** Targets are Bora's decision. Where a target already exists in a plan file it is quoted with its source and treated as a proposal until Bora confirms it. Base: main `def4215b`. Every cell carries one label:

- **KANIT**: a committed fixture, a test I ran, or a file/PR that shows it (source named).
- **TAHMİN**: reasoned, not measured.
- **BİLİNMEYEN**: nobody has the number; the cell says who can get it.

All automated numbers are the **season Demo (fictional), 375x812 unless stated, fixed clock 2026-11-20, Chromium** (WebKit only in CI). They say nothing about a phone in a field, glove use, sun, or a person's speed.

## 1. Definitions

| # | Measure | Exactly what | How, who, how often | Target |
|---|---|---|---|---|
| a | **Task time** | Seconds from «task text read» to «saved/found», per job, plus wrong taps | Human stopwatch, Bora, tp-9 rounds: owner monthly (~20 min, tasks 1-4; 5 not runnable), worker every 2 months (W1-W3, Bora observes, Demo farm only). Automation cannot give it | none decided |
| b | **Taps + scroll** | Per job: taps, typed chars, choices, scrolled px (smallest scroll that shows the target between the fixed bars), screens. Counts exact, px has 5 % tolerance | pe-3 ratchet `app/tests/e2e/task-budgets.spec.ts` on every CI run; budgets in `app/tests/fixtures/tap-budgets.json` only go down. Jobs: O2, O4, O5-note, O7, O8, W1, W2 (no O3/O6 exist). New jobs are measured with the same driver `helpers/tap-count.ts` | none decided; design-plan proposals in §3 |
| c | **First-screen answer** | A fixed list of farmer questions per screen; each is Y only if the answer is drawn above the fixed bars (Σήμερα/Παραγγελίες: above the tab bar, y 755; worker: 724 px usable) with no tap and no scroll. Score = Y / questions | Σήμερα: dv-29 contract `first-screen.spec.ts` (6 subjects x 4 widths x 3 clocks x el/tr/en), CI. Worker/Orders: op-5 / op-4 style probes, on request | none decided |
| d | **Correct-record rate** | Share of a weekly sample of records that match reality. «Records»: sprays, harvests, orders. Also: amendments per record, share flagged `missing_*` / `late_entry` (completeness proxies, not truth) | Bora, real farm, **weekly sample of N records (proposal N = 10, TAHMİN of effort ~10 min; his choice)** against the field, the label, the delivery note. Paper sheet; nothing tracked or uploaded. Proxies: he reads «Αρχείο ψεκασμών» («{n} εγγραφές χρειάζονται συμπλήρωση», «Σημάνσεις» column) | none decided |
| e | **Data integrity** | Pass/fail of named invariants (op-3 table, §5) and the state of the SQL chain (op-1) | Tests + analysis; the sağ kol updates the table when a PR merges | «Fail = 0 reachable» is the only sensible target; Bora confirms |
| f | **Farmer workload** | Proposals only (§6): minutes per day in the app, places a fact is typed or read twice | Bora self-report, weekly; counts from existing analyses | none; all **ESTIMATE** |

A complete record can still be wrong, so (d) is only measured by the sample; the proxies never replace it. A **Demo cannot measure (d)**: its data is invented, so the rate is **BİLİNMEYEN until Bora runs the first sample**.

## 2. Baseline: task time and correct-record rate

| Measure | Today | Label |
|---|---|---|
| Task time, tp-9 owner tasks 1-4, worker W1-W3 | no round has been run (`RESULTS.md` does not exist yet) | BİLİNMEYEN: Bora's first round |
| Estimate for orientation only | pe-3/op-5 use ~1.5 s per tap; a person with reading is slower; do not report as a measurement | TAHMİN |
| Correct-record rate | never sampled | BİLİNMEYEN: Bora's first weekly sample |
| Amendments per record, `late_entry`, `missing_*` share on the real farm | the app shows counts in «Αρχείο ψεκασμών»; nobody has copied them | BİLİNMEYEN: Bora reads, monthly (PLAN §6) |
| Records per week | the app does not show it; Bora counts | BİLİNMEYEN (not collected) |

## 3. Baseline: taps and scroll (b)

**3.1 pe-3 budgets = today's committed baseline** (KANIT: `app/tests/fixtures/tap-budgets.json`, Chromium; WebKit px in brackets; `node docs/measurement/scoreboard.mjs` prints this).

| Job | Taps | Chars | Choices | Scroll px | Screens |
|---|---|---|---|---|---|
| O2 order gap per crop and client | 2 | 0 | 1 | 2009 (2006) | 2 |
| O4 owner harvest, 12 crates | 6 | 2 | 3 | 409 (450) | 3 |
| O5-note note for tomorrow (stands in for «assign work») | 3 | 23 | 0 | 2051 (1951) | 2 |
| O7 add a customer order | 6 | 2 | 2 | 2344 (2260) | 4 |
| O8 07:00 mark one load loaded | 4 | 0 | 1 | 1946 (2045) | 4 |
| W1 worker marks a job done (picker path) | 4 | 0 | 1 | 261 (258) | 1 |
| W2 worker harvest 12 crates | 7 | 0 | 2 | 1221 (1197) | 2 |

Gaps (BİLİNMEYEN, no count exists): **recording a spray** (tp-9 task 1) and **the register fill + CSV** (task 4) have no pe-3 job; only "open the spray form = 1 tap" is measured (op-2). The same `Count` driver can add both; not done here (app test code).

**3.2 Jobs added by op-2 and op-5** (KANIT: `docs/reviews/2026-12-10-op-2-today-standard-vs-b.md` §3.4 and `…-op-5-worker-owner-technical.md` §4; taps / scroll px; Chromium 375).

| Job | Today (standard Σήμερα / worker, later day, el) | Note |
|---|---|---|
| Spray form open / harvest form open | 1 / 0 and 1 / 0 | `?today=b` preview: 2 / 0 (one more) |
| Late job: open the first | 1 / 541 | B: 2 / 0 |
| Why is the **second** unknown wait unknown | 2 / 619 | B: 1 / 0 |
| Loads: open what leaves | 1 / 352 | B: 1 / 0 |
| «+ Ανάθεση» open | 1 / 426 | B: 2 / 0 |
| Worker: «Έγινε» with picker / with a start chip | 4 / 0 and 3 / 49 | Hindi: 0 → 115, 49 → 159 px |
| Worker: harvest 12 crates (7 taps) | 7 / 957 | Hindi 1142 px; chars 0 |
| Worker: observation / note for tomorrow | 5 taps, 9 chars / 549 and 2 taps, 9 chars / 918 | |

Not on main: PR #1272 (op-4, open, not merged) reports Παραγγελίες page height 5133 px (main) → 1255 px default section, 0 buttons that move, add an order 6 taps / 2344 px → 7 / 227, mark loaded 4 / 301 → 4 / 381 (KANIT in the PR body; Chromium; not verified by me).

**3.3 Existing plan numbers, proposals until Bora confirms** (`docs/design/v2/PLAN.md` §6, approval status not checked): Σήμερα ≤ 1800 px (today 1984 at 375, op-2); owner harvest 6 taps (today 6); worker «Έγινε» 3 taps (today 4 picker / 3 chip); worker harvest 4 taps (today 7); worker first own job ≤ 450 px (today 408 later day, **1010 first day**).

Discrepancy kept visible: op-5 measured W1 scroll 0 px and W2 957 px (its start state differs), the budget says 261 and 1221. The budget is the ratchet value; the cause of the difference is UNKNOWN (op-5 §1).

## 4. Baseline: first-screen answer (c)

**Σήμερα, standard screen** (KANIT: dv-29 `first-screen.json`, 117 known violations of 216 checks; op-2 §3.1).

| Question the farmer asks | Inside first screen? | Source |
|---|---|---|
| May I enter a field? (re-entry line) | **yes**, all 4 widths, 3 clocks, 3 languages (0 violations) | first-screen.json |
| Which wait is unknown? | yes for the first one; the second sits inside a closed fold (2 taps + 619 px) | contract + op-2 §3.2 |
| What is the first free cut row? | yes at 375/390/430; **no at 320** (9 of 36 cases) | first-screen.json |
| How many plantings are held/unknown? | **no**, 36 of 36 (131 px under the 812 line at 375) | first-screen.json, op-2 |
| What do the orders miss? | **no**, 36 of 36 (line at y 1043) | same |
| First overdue/today job | **no**, 36 of 36 (late jobs at y 1193) | same |
| How many crates to cut or load today? | **no, on neither screen**: needs 1 tap | op-2 §3.3 |

Score on the six contract subjects: **3 of 6** at 375/390/430, 2 of 6 at 320 (KANIT, same in el/tr/en and at 07:00, 12:30, 18:00). `?today=b` (a preview, not the default) lifts the order, late-job and hold lines into the first screen but carries two defects (op-2: «0 είδη» for unmapped orders; a 3 ms to ~265 ms frame without the named wait lines) and a longer page (2122 vs 1984).

**Worker home** (KANIT: op-5 §2-3; Νίκος; 724 px usable at 812). Re-entry line: inside in 8 of 8 width x language cases. First own job «what» at y 408-458 (inside) on a later day, **1010 (outside) on the first day** while the privacy card is open; dose inside later day; «Έγινε» inside in Greek, bottom 823 in Hindi (**outside**, 724 limit). No crate target on the card. Text under floor: 0; targets under 72 px: 0 (ui-scan agrees).

**Παραγγελίες**: the first-screen contents of main were not measured as a set (BİLİNMEYEN). What exists: order gap per crop and per client needs 2009 px of scroll (O2), tab page height 5133 px at 375 (#1272 body); #1272 proposes one section at a time (default 1255 px). Not on main.

**ui-scan on main** (KANIT: op-2 §3.5; `docs/measurement/op-5/ui-scan-worker-rows.md`): Σήμερα at 320/375/390/430: no overflow, 0 targets under 44 px, 0 text under 14 px, 0 axe serious/critical (heights 2369/1984/1984/1955). Worker at 320-768 px, el and hi: all rows clean (heights 2277-2841). A full ui-scan of the other tabs is not committed (`cd app && npm run ui-scan`, writes `app/ui-scan.md`); the script reads it when present.

## 5. Data integrity (e)

**5.1 op-3 invariants** (`docs/reviews/2026-12-10-op-3-orders-stock-technical.md` §2: probe on `3c90e1ac`, 13 failed | 10 passed; the probe file was not committed, so I did not re-run it). Status today = op-3 verdict plus the merged fixes; the fix PRs' own tests I re-ran on main `def4215b`: `store-out-atomic`, `owner-records-keep-unmoved`, `harvest-one-count` and `tap-budget` unit files, **4 files, 25 tests, all passed** (local, `npx vitest run`, 2026-12-10).

| Status | Invariants |
|---|---|
| **HOLD** (pass; A8 holds only because it is not modelled) | B1 unreadable table is unknown, C1 held/unknown planting never counted as supply, A8 half crates: holds / not modelled (a half crate cannot be recorded at harvest) |
| **FIXED on main**, with their own tests | A4 two «Φορτώθηκε» taps both kept (#1267); B6 server order with no crop row is counted as «not counted» and B7 unmoved order is kept and retried (#1269); A7 and A9 every screen counts the same harvested crates (#1270) |
| **FAIL, waits for Bora's answer** | A1 same order in Κλούβες and Aloni counted twice (16 vs 8; Q1 which source wins, plus a client matching); A2 one load debited twice (same Q1); A3 direct-dispatch crates lower the store, −5 (Q4); A5 cancelled order keeps debiting (Q5) |
| **FAIL, no Bora question needed, not fixed** | B4 «Αύριο φεύγουν» leaves unlinked orders out (5 shown, 10 crates unlinked); B5 board «στην αποθήκη» does not say 30 crates have no destination |
| **NOT MODELLED** (no number is shown, so nothing misleads) | C2 stock promised to another client, C3 yesterday's untapped loads (Q4), C4 shelf life / discard record (Q2) |
| Not counted | A6 retried order double count: evidence belonged to PR #1085, open again (see §5.2); B2, B3 exist in code but the form and server reject such rows |

Count: of the **11 counted violations, 5 are fixed on main, 6 remain** (4 wait for Bora, 2 need only a fix). Eight were reachable in normal use (A1, A2, A3, A5, A7, A9, B4, B5); of those A7, A9 are fixed, **6 reachable violations remain** (KANIT: op-3 table + merge commits `5f37995f`, `9beeecab`, `cf75ce36`). Unknown (op-3 Q7): whether Bora's phone has confirmed migrations 0036/0037.

**5.2 op-1 SQL chain** (`docs/reviews/2026-12-10-op-1-safety-order.md`; PR states read today by `gh api`). Nothing is applied by me; production is never read.

| Item | State today | Label |
|---|---|---|
| #922 (0043, an archived worker loses access) | open, review-complete (bekçi ONAY + Codex «no major issues» on head `bdfca832`); Bora merges and applies | KANIT |
| #973 (0044, refuse a write on an old row version) | open, same, applies only after #922; protects nothing until the phone half ships | KANIT |
| #975, #979 (phone half of ev-38), #1085 | closed by accident on 10 Dec 12:31:58Z (all three within 2 s of the merge of #1268) and reopened 13:55:39-42Z; heads unchanged, nothing lost, still unmerged. Cause: line 12 of #1268's body reads «unit/typecheck on the resolved #975, #979, #1085 trees», and «resolved #N» is a GitHub closing keyword (body unchanged since 12:31:58Z) | KANIT (sağ kol, 10 Dec; the quoted line) |
| Is 0042 applied in production? Archived workers with live access (RUNBOOK §18)? | repo says `EXPECTED_MIGRATION = '0041'`; no read-only check has been run | BİLİNMEYEN: Bora runs the read-only SQL |
| Number of integrity failures that can reach a spray or harvest record | none found by op-3 (sprays/harvests are append-only); the exposure is ex-worker access (#922) and lost edits (#973) | TAHMİN |

## 6. Workload (f): proposals, all ESTIMATE or UNKNOWN

| Proposed indicator | Today | Label |
|---|---|---|
| Minutes per day Bora spends in the app (weekly self-report, tp-9 stopwatch round extended) | no data | BİLİNMEYEN |
| Places the same fact is typed: orders (Κλούβες and Aloni) | 2 | KANIT (op-3 A1); whether Bora types both: BİLİNMEYEN |
| Places one number is read twice with different words | `?today=b` only: 2 pairs («4 χωρίς αναμονή» = «4 φυτεύσεις»; 5 and 7); the three «7 days cut» numbers disagreed (7/0/none), fixed by #1270 | KANIT (op-2 §5, op-3 A9) |
| Scroll px per working day (sum over jobs x frequency) | needs how often each job is done | BİLİNMEYEN; the px per job are in §3 |
| Taps to start a record (spray, harvest) | 1 and 1 on the standard screen | KANIT (op-2) |
| Hours of paper / messages the app replaced | no data | BİLİNMEYEN: ask Bora |

## 7. What only Bora can provide, and decide

1. **Measure:** the first owner round (tasks 1-4, stopwatch, seconds + wrong taps) and one worker round (W1-W3), both on the Demo farm (PLAN §3-4).
2. **Measure:** a weekly sample of N = 10 real records against reality, counting the right ones (proposal; he may choose another N); copy the three register counters monthly.
3. **Decide:** a target per measure after round 1 (PLAN §9.3); the first-screen score he wants; whether design-plan numbers in §3.3 are targets.
4. **Answer** op-3 Q1, Q4, Q5 (they unblock A1, A2, A3, A5) and op-1 U1 (0042) by running the read-only SQL.
5. **Decide** if the daily summary shows this table instead of PR counts (the sağ kol pastes `node docs/measurement/scoreboard.mjs`; rows marked BİLİNMEYEN stay visible until filled).

## 8. How the daily summary uses it

One line per measure, label always shown: «Taps+scroll: unchanged / lower / higher than baseline (KANIT: CI)»; «First screen: 3 of 6 (KANIT)»; «Integrity: 6 reachable failures open, 0 new (KANIT)»; «Task time, correct-record rate, workload: BİLİNMEYEN until Bora's round». A new PR changes a row only if its test or measurement says so. A baseline row is replaced with a dated line, never edited silently.
