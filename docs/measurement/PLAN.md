# Measurement plan (tp-9)

Status: draft for Bora, 2026-12-10. Source: team meeting 2026-11-30, paper `docs/meetings/2026-11-30/papers/5-product.md` §4 and `MINUTES.md` §9. No code. No number below is a target: **Bora sets every target after the first round**; this plan invents none.

## 1. Why, and the one rule

The app has 70+ screens; usability was scored 5.5/10 on 2026-11-28 (a team judgement, not a measurement). We have no measured usability number yet. Rule:

> **No new feature without a measurement.**

**Status: proposed, waiting for Bora's approval. Not in force.** Until Bora approves, nothing here stops any approved `sirada` item. Scope if approved: (a) the seven items already moved to `ertelendi` (§8), and (b) NEW screen proposals that are not on the always-allowed list (§7). Existing approved `sirada` items are not stopped by this rule. If Bora approves: a new screen proposal waits in `ertelendi` (never deleted) until the first two rounds are recorded in `docs/measurement/RESULTS.md` (created after round 1); then Bora and the right arm re-read §8 together and move items back.

## 2. What is measured, by whom, how often

| Round | Who measures | Who is measured | Frequency | Length | Device |
|---|---|---|---|---|---|
| Owner | Bora himself | Bora | monthly | ~20 min | his iPhone, real app |
| Worker | Bora observes | one worker at a time | every 2 months | ~10 min | the worker's own phone or the farm phone |
| Pilot | Bora (phone call / visit) | each pilot farm | see §5 | short | farm's own phone |

First owner round: **the first week Bora chooses** (the planned week of 7 Dec 2026 has passed; no date is invented). Next rounds: same weekday each month.

## 3. Owner round (~20 min)

Use the **Demo farm** (Κτήμα επίδειξης) for the five tasks (safety rule 4: sprays and harvests are append-only, so a task on the real farm would leave a record that cannot be deleted); use the stopwatch of the iPhone. For each task write: result (`alone` / `with help` / `failed`), seconds, wrong taps (count of taps that did not lead forward). "With help" means Bora asked someone or this plan's author. Do not count reading the task text.

| # | Task (5-product §4, verbatim) | Where it starts in the app (Greek as on screen) | `el.json` keys |
|---|---|---|---|
| 1 | Record yesterday's spray with start time, dose and 2 parcels. | Σήμερα → «Νέος ψεκασμός»; fields «Ημερομηνία και ώρα έναρξης του ψεκασμού», «Δόση που εφαρμόστηκε» | `spray.add`, `spray.start`, `spray.dose` |
| 2 | Record a harvest of 6 crates from a free planting and print the label. | Σήμερα → «Καταγραφή συγκομιδής» → «Κλούβες» → «Καταγραφή»; then «Ετικέτα κασέλας» → «Εκτύπωση ετικέτας» | `harvest.add`, `harvest.crates`, `harvest.save`, `ui.crate.open`, `ui.crate.print` |
| 3 | Find how many crates are missing for tomorrow's orders. | tab «Παραγγελίες»: «Αύριο φεύγουν: {n}» and «Συγκομιδή στην αποθήκη» | `ui.tab.orders`, `ui.store.tomorrow`, `ui.store.title` |
| 4 | Open the spray register, bring one incomplete record to complete, export the machine CSV. | Άλλα → «Αρχείο ψεκασμών (προσχέδιο)» (page title «Αρχείο ψεκασμών») → «{n} εγγραφές χρειάζονται συμπλήρωση» → «Αρχείο για μηχανή» | `tab.more`, `register.open`, `register.title`, `register.fillcount.other`, `register.csv.machine` |
| 5 | (after ar-4) From a crate label, say which sprays and which customer belong to the lot. | **Not runnable yet.** ar-4a (data) is merged, ar-4b (the «Ιχνηλασιμότητα» screen) is not; no screen key exists. | none yet |

Notes found while checking `el.json` (main `4b1d23ae`):
- The paper calls the register «Μητρώο». That word is **not** in `el.json`; the screen is «Αρχείο ψεκασμών» (`register.title`). Always use the on-screen name.
- Task 3: the app shows tomorrow's ordered crates and the store stock as two numbers; no «missing» line exists today. Whether Bora can derive the answer alone is exactly what the task measures. Do not add a line before measuring.
- Task 5 is skipped (recorded as `not run`, never as `failed`) until ar-4b is merged. Do not score it before then.

### Greek SUS: not verified, deferred

**Not verified: no published Greek SUS wording was read in a primary source.** This is a hard stop, not a gap to fill:
- We do **not** translate SUS ourselves, and we do not paraphrase from memory.
- The SUS is used only when a published, validated Greek version is available **and** its item wording is read in the original paper and cited here with full reference and link.
- Leads found by a web search on 2026-12-10, titles only, **wording unread** (the hosts that hold the full text could not be opened from this session): Katsanos, Tselios, Xenos, «Perceived usability evaluation of learning management systems: a first step towards standardization of the System Usability Scale in Greek», 2012 conference paper (venue and year unconfirmed by the record seen); Orfanou, Tselios, Katsanos, 2015, International Review of Research in Open and Distributed Learning (IRRODL). Open task for the next measurement-team run: open these two with network access, confirm the reference, copy the Greek wording only if the paper prints it, and record the licence/permission to reuse it.
- Until then the owner round has **tasks only**. The SUS benchmarks quoted in the paper (average ~68, good ~71, 85+ excellent) are secondary and are not used as targets.

## 4. Worker round (every 2 months, ~10 min, Bora observes)

**Done on the Demo farm with the Demo worker, never on the real farm** (W1 and W2 would leave append-only, legally relevant records; W3 would need a real spraying). On main the Demo worker view is Άλλα → «Ρυθμίσεις και σύνδεση» → «Προβολή εργάτη (επίδειξη)» (`more.workerView`, `more.settings`; shown below the Demo card, only while the Demo farm is active). Three tasks; score **only** `alone` / `with help` / `failed` and number of errors. No SUS, no timing pressure, no questions about the person.

| # | Task | Screen text (Greek; the worker sees the Hindi of the same key) | Keys |
|---|---|---|---|
| W1 | Mark a job «Έγινε» and give the start time. | «Σημερινές δουλειές» → «Έγινε»; start chips «πριν από 30 λεπτά» … «πριν από 3 ώρες»; «Ώρα έναρξης του ψεκασμού» | `worker.jobs`, `worker.done`, `worker.start`, `startchip.m30`..`startchip.h3` |
| W2 | Record a harvest count. | «Συγκομιδή» → «Κλούβες» | `worker.tab.harvest`, `harvest.crates` |
| W3 | Read the re-entry lock and say whether the field can be entered. | «Μην μπείτε στο χωράφι μέχρι {d}: μόλις έγινε ψεκασμός.» | `worker.lock.running` |

**Privacy (CLAUDE.md safety rule 5; C5 in the paper):** no worker name, no per-person history and no ranking is stored in the app, in this repo, or in `RESULTS.md`. Results are written on Bora's paper sheet, or on the one-page table in `OLCUM.md` with the line labelled only «İşçi 1, İşçi 2…» for that round, with no link to a name. A task result is never used to judge a person; it judges the screen. Nothing here asks for data beyond the TECH-SPEC list.

## 5. Pilot measures (5–10 neighbouring growers)

The success line for the pilot is **Bora's decision, written before the pilot starts**. Measures, all collected by phone or visit, none by tracking:
1. SUS at week 2 and week 8: only once §3 has a verified Greek version; otherwise the owner-round tasks 1, 2, 4 are repeated on the farm.
2. Time to the first complete spray record (one number per farm, noted by Bora).
3. Share of that farm's sprays with no `missing_*` flag in the register (the farm reads it from its own phone; nothing is sent to us).
4. Active farms at 30 / 60 / 90 days, by phone call.
5. Exit interview for every farm that stops; reason in one of four boxes: unfamiliarity / cost / no fit / bug (the first two were the top reasons in the survey cited in R1, secondary).

No pilot measure reads a neighbour's prices, customers or sprays. Pilot data rules are in the readiness checklist (5-product §5, open).

## 6. Signals from Bora's own data (no analytics, no tracking)

Read-only, on the **real** farm (reading changes nothing; tasks are never done there). Only what the app actually shows:

| Signal | What the app shows | Where |
|---|---|---|
| Late entries | A spray flagged `late_entry` («καθυστερημένη καταχώριση», `spray.flag.late_entry`) when it was entered **more than 7 days** after it happened (`spray.late.error`). No 24-hour counter exists. | «Σημάνσεις» column (`register.col.flags`) of «Αρχείο ψεκασμών» |
| Incomplete records | «{n} εγγραφές χρειάζονται συμπλήρωση» (`register.fillcount.other`) | top of «Αρχείο ψεκασμών»; also the line on Σήμερα |
| Backup age | Only a red warning `backup.stale`: shown on the real farm when the last backup is **older than 7 days or missing**. It shows **no day count**. | any screen; backup page: Άλλα → «Ρυθμίσεις και σύνδεση» → «Αντίγραφο δεδομένων» |
| Records per week | **The app does not show it**; Bora counts by hand. | none |

Bora copies these into the table in `OLCUM.md` once a month. Nothing is uploaded.

## 7. Always allowed without a measurement

Only work that serves one of: the 2027 spray register, the morning cut, the order → harvest → label chain; plus bug fixes (`hata`), security/privacy fixes, backup/restore fixes, and this plan's own files.

## 8. Deferred until the first two rounds are recorded

Moved to `ertelendi` on 2026-11-30 (not deleted; approvals stay):

| Id | What |
|---|---|
| ar-7a | observed dew/frost against the stored forecast |
| ar-7b | «Παρατηρήσεις και πρόγνωση» card + CSV for the agronomist |
| ar-8a | water analysis EC line and monthly m³ per στρ. |
| ar-8b | monthly water total per shared source |
| ar-9a | «Γιορτές» strip (Clean Monday, Easter) |
| ar-10a | «Σπόροι που χρειάζονται» list |
| ev-52 | harvest forecast back-test |

Also waiting on the same rounds, from the paper's «park» rule: any new screen proposal that is not in §7 (only if Bora approves the rule, §1). Note: ar-4b («Ιχνηλασιμότητα») serves the order → harvest → label chain and is **not** deferred; it is also the screen task 5 needs.

## 9. After each round

1. Bora fills the table in `OLCUM.md` (paper first, then the page).
2. The right arm copies the numbers to `docs/measurement/RESULTS.md` and opens one `hata`/`tasarım` item per failed or helped task, naming the screen; never a fix without the item.
3. After round 1 Bora writes the targets (one line per task) into `RESULTS.md`; before that no pass/fail is stated.
4. After round 2 the rule in §1 is reviewed and §8 re-opened.
