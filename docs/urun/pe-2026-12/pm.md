# Product-manager review: Aloni (pe-1)

Evidence: `$S/pe/evidence/` (main bc05bca, season Demo, 375×812, Fri 20 Nov 12:30 Athens). The process numbers come from origin/main 43ab7e2, the GitHub REST list of 912 closed PRs, and `durum.json` / `REPORT.md` on main. KLM seconds are estimates.

## 1. Verdict
- **What helps most today:** the safety status needs no taps. The REI line sits at the top of Σήμερα (O1) and costs the worker 0 taps (W3). «Can I cut X» takes 1 tap (O3). A harvest goes into the store automatically (L9).
- **What costs him most:** the daily chain order → cut → load is spread over several screens and gives two answers. 11 of its 21 links are missing, and the board's «Λείπουν 20» contradicts the crop sheet's «Καλύπτεται από την αποθήκη». Loads cannot be closed after 12:00, non-spray work cannot be assigned, and the harvest confirmation appears off screen.
- **Process:** 876 merged PRs in 15 days. The scheduler's next picks are engineering items, and about 59 decision entries wait for Bora.
- **What to do:** connect the existing screens, give each fix an e2e budget, and land it before the 15 Dec freeze. That leaves about 13 days.

## 2. Jobs-to-be-done

| # | Job (how often) | Today, measured | Verdict |
|---|---|---|---|
| J1 | Is anything dangerous? (daily) | O1: 1 tap. W3: 0 taps. No spray-window verdict, which is correct while the rules are unsigned. | good |
| J2 | What can be cut? (daily) | O3: 1 tap | good |
| J3 | What must be cut for the orders, per crop and per client? (daily) | O2: 2 taps, 12 scrolls (1,798 px), two places. Per-client shortfall is not shown anywhere. | painful |
| J4 | Tell workers what to cut or do (daily) | No cut list for workers. A non-spray job cannot be created (O5). The free-text note costs 23 characters and 2,117 px of scrolling. A spray job stops at the dose, with a wrong error message (O5-spray, B4). | impossible |
| J5 | Record a harvest (daily, owner and worker) | O4: 6 taps, 3 choices, 11.7 s. W2: 7 taps. The confirmation is off screen (B1). | effort OK, trust poor |
| J6 | What is in the store? (daily) | O9: 1 tap, 1,711 px of scrolling | OK, but only as accurate as the load marks |
| J7 | Load and dispatch per client (daily) | O8 at 07:00: 4 taps for one crop of one client. After 12:00 it cannot be done (O8-noon). The card never shows «loaded». There is no «delivered» state. | painful / impossible |
| J8 | Add an order (daily or weekly) | O7: 6 taps, 2,214 px, 4 screens. Bug B2. | painful |
| J9 | Record a spray (weekly) | O6: 7 taps, 5 choices, 15.6 s. The label gates are clear. | OK |
| J10 | Can I spray this afternoon? (as needed) | O11: 3 taps, numbers only, by design | OK |
| J11 | Spray history of a parcel (inspection) | O10: 2 taps | good |
| J12 | Worker: see my jobs, mark one done (daily) | W1: 4 taps, 1,487 px of scrolling, 10 s undo | OK |
| J13 | Crates and money per client (weekly or monthly) | No statement exists. Ταμείο rows carry no client (L18). | impossible |

## 3. Findings

1. **The chain is mostly unlinked.** Of 21 links, 4 exist, 6 are partial and 11 are missing (links.md).
   - The Κοπή block shows no order numbers.
   - On the board, «Έτοιμες φυτεύσεις: 1» cannot be tapped (L3, L4).
   - Hurts Bora daily.
2. **One fact, two numbers.** For Σπανάκι tomorrow, the board says «Λείπουν 20». The crop sheet opened from the same row says «Στην αποθήκη: 46 / Καλύπτεται από την αποθήκη» (B8, E2).
   - In the «48 missing» shown on Σήμερα, three of the five crops have more crates in store than were ordered: Μαϊντανός 14 vs 19, Ρόκα 10½ vs 12, Σπανάκι 20 vs 46 (O2, O9).
   - More of the same: «1 δουλειά» next to «Αναλυτικά (2)» for one spray (B5, D8b), and one REI time written as «έως», «μετά τις» and «από» (E3).
   - Hurts Bora daily and makes every number less trustworthy.
3. **Loading has no end and stops at noon.**
   - «Φορτώθηκε» exists only per crop × client, inside a crop sheet, and only for the board's day. After 12:00, today's loads cannot be marked (O8-noon).
   - The dispatch card never changes (L13), and there is no «delivered» state (L14).
   - The store goes down only through «Φορτώθηκε» (`stock/store-out.ts`). A load not marked before noon therefore leaves the store overstated.
   - Daily.
4. **Non-spray work cannot be assigned (O5).**
   - The database already allows other job kinds (`jobs.kind 'other'`, TECH-SPEC and migration 0003).
   - But the functions that let a worker mark a job done accept only sprays (migrations 0013–0038).
   - The day notes (migration 0039, applied) do reach workers, but they have no worker or parcel field.
   - Hurts Bora and the workers daily.
5. **Saves are invisible.** After a harvest save, the confirmation sits 983 px above the screen for the owner (O4) and 691 px for the worker (W2) (B1).
   - This invites double entries in append-only records, which can only be corrected with amending rows.
   - Owner and workers, daily.
6. **Σήμερα puts the actionable items last.**
   - Orders and jobs get 0 px of the first 755 px; weather gets 126 px and records/admin 133 px.
   - The page is 2,080 px long (2.56 screens).
   - Facts repeat (D1–D12); the overdue count appears 3 times.
7. **Orders are buried and buggy.**
   - Reaching «Πελάτες» takes 2,214 px of scrolling (O7), and the order form offers 17 crop chips.
   - With the season Demo, the client page says «Δεν υπάρχουν παραγγελίες» while the dispatch shows his 10½ crates. A new order creates a second card for the same client (B2).
   - It is still open whether Bora types orders here or in Κλούβες (open decision #25), so this may be double typing.
8. **The process produces volume, not outcomes.**
   - 876 PRs merged in 15 days. 30% are record or docs-only PRs; in 24–30 Nov it was 52%.
   - Today.tsx got 72 commits (+729 / −445 lines) for a file that is now 284 lines.
   - There are 5 bug items on the floating «+» alone (hata-2, 4, 38, 39, 43), and at least 16 PRs only fixed test races.
   - Real use is not measured. The connection to the server (LIVE sync) is off, the real-account check is still unticked in STATUS.md, and Bora's real 2026 sprays are not entered yet (open decision #43).
   - The scheduler's next picks are ev-17, 18, 21, 38, 46, 51, 53 and 54. None of them serves a farmer task.
9. **Bora carries too many decisions.**
   - The open-decisions list (`bekleyen_kararlar`) has 78 entries: about 19 answered but still listed, 16 wording approvals, 16 internal «should we open an item?» questions, and only about 8 real product questions.
   - REPORT.md gained 151 run reports since 24 Nov (28.5k words); 128 of them ask him for a decision, and 33 were written on 29 Nov alone.
   - 83 of the 193 queue entries rest on blanket approvals.
10. **The chain's words are inconsistent.** 43 of 70 sampled strings are flagged, 30 of them for inconsistent terms:
    - «Αποθήκη» means both the harvest store and the input stock.
    - «Σημείωση» means both an observation and a note.
    - The «Φορτώθηκε» button reads like a status, not an action.
    - Bora's own words (VOICE.md): «çiftçi bu ne bu nedir diye keşfedene kadar uygulamadan sıkılır».

## 4. Proposals, ranked (all costs rough)

**P1. Task budgets and timed sessions with Bora (new PM-5, absorbs tp-9 and ev-53)**
- **What:** move the counting script (`scripts/run.cjs`) into the e2e suite. A committed JSON file records taps, scroll px, screens and completion for O2, O4, O5, O7, O8, W1 and W2; the numbers may only go down, like dv-1. First 20-minute timed session on Bora's iPhone in the week of 7 Dec.
- **Benefit:** every other item gets a real before → after.
- **Cost:** S–M.
- **Risks:** none; it only adds tests.
- **Success:** the budget file exists and is green; the first session is timed with a stopwatch.

**P2. Make saves visible (new PM-1, with hata-32)**
- **What:** after saving a harvest, the owner's confirmation moves from −983 px to the visible screen, the worker's from −691 px. The worker's sticky «Καταγραφή» button stops covering the chips.
- **Cost:** S. These are bug fixes, so they can also merge during the freeze.
- **Risks:** none.
- **Success:** an e2e test checks the confirmation is inside 375×812 after a save, for owner and worker; the overlap test passes at 320, 375 and 390 px.

**P3. One morning cut view (ar-1a, then dv-24, ar-1b, ar-1c)**
- **What:**
  - Each crop in the Κοπή block shows «λείπουν N».
  - A «Κοπή» button on each free row opens the harvest form with that planting chosen: O4 goes from 6 taps to 5, and from 3 choices to 2.
  - The cut list goes to the workers as the existing day note, without client names.
- **Benefit:** J3 changes from two places and 1,798 px of scrolling to one block.
- **Cost:** M.
- **Risks:** held and unknown plantings never get the button and never count (QA P0-2, escape tests). Workers never see customers.
- **Success:** the O2-crop budget is at most 1 tap and 400 px; Bora's timed «send the cut list» task.

**P4. Close the loading loop with one gap number (new PM-2)**
- **What:**
  - «Φορτώθηκε» per client on the dispatch card, today and tomorrow, also after 12:00, reusing the existing `markLoaded`.
  - The card shows «loaded».
  - The board and the Σήμερα line use the same store-aware number as the crop sheet.
  - A direct-load harvest picks the receiver from the client list instead of free text (L7).
- **Benefit:** O8-noon goes from impossible to 1 tap per client; two numbers become one.
- **Cost:** M. The marks stay on the phone, as today.
- **Risks:**
  - Unmarked loads would make the gap look smaller. Show «unmarked loads: N» rather than guess.
  - Held crops never count.
- **Success:** an e2e consistency test checks board = crop sheet = Σήμερα before and after a load; O8-noon completes.

**P5. Assign any job through the existing day note (new PM-3)**
- **What:** worker and parcel chips prefill «Σημείωση για αύριο».
- **Benefit:** O5 goes from impossible to at most 4 taps. Only the task word is typed (23 characters → about 10), and the scroll drops from 2,117 px to at most 400 px.
- **Cost:** S.
- **Later:** a SQL item for a job of kind 'other' that a worker can mark done, only if Bora's answer to Q2 needs it. Bora applies it.
- **Risks:** a note is not an audited record; the screen says so.
- **Success:** the O5 budget.

**P6. Σήμερα first-screen contract (dv-29, dv-37, chain slices of dl-1)**
- **What:**
  - The order gap and the first job come into the first 812 px; safety lines stay first.
  - One «+» frees 104 px and ends the «+» bug series.
  - The duplicates in B5 and D7 go.
- **Cost:** M (previews for Bora).
- **Risks:** the REI line and the unknown-wait line must never drop below the fold; a contract test guards this.
- **Success:** the dv-29 contract is green; Σήμερα's height is tracked.

**P7. Order entry (new PM-4; ar-6a too if Bora answers «in Aloni» to Q1)**
- **What:**
  - «Νέα παραγγελία» at the top of Παραγγελίες and on each dispatch card.
  - The client's usual crops come first.
  - Fix B2.
- **Benefit:** O7 goes from 6 taps, 2,214 px and 4 screens to at most 5 taps, 400 px and 3 screens.
- **Cost:** S–M.
- **Risks:** keep Demo and real data apart.
- **Success:** the O7 budget is met, and the client page lists that client's orders.

**P8. Spray ↔ order, and fewer unknowns (tp-7, ev-41)**
- **What:**
  - The spray form shows tomorrow's orders for that crop and the signed PHI cut date, or «άγνωστο».
  - «Δείτε γιατί» names the product and opens its label in 1 tap.
- **Cost:** S–M.
- **Risks:** information only: no threshold, no default (safety rules 1–3).
- **Success:**
  - An e2e test shows the line in the Demo.
  - The number of «άγνωστο» on screen is reported and is never lowered by a default.

## 5. Queue re-rank

**Top 15:**
1. PM-5 + tp-9
2. PM-1
3. ar-1a
4. PM-2
5. dv-24
6. ar-1b
7. PM-3
8. dv-29
9. PM-4
10. tp-7
11. hata-32
12. ev-41
13. dl-1 (with dt-2)
14. dv-37
15. ar-1c

**After that:**
- ar-6a, if Bora answers «in Aloni» to Q1.
- tp-14: it saves a tap, but adds «unknown» crates to the store; measure their share.
- tp-10.
- tp-12 and ev-46 (both SQL), before the first real worker.
- tp-19 and tp-18.
- ev-40 merged with dv-31, then dv-25.
- ar-5a/5b and ev-49 part 2, after P4.
- tp-8 and tp-15.

**Merge:**
- dt-2 into dl-1.
- tp-9 and ev-53 into PM-5.
- dt-10 and dv-32 into dv-22.
- dv-31 into ev-40.
- dv-30 into dv-35.
- ar-21 step b into tp-11.
- The crate-counter part of ev-48 into PM-1.

**Defer until after this program:**
- dv-22: until the first real worker week.
- Restyles away from the chain: dv-23, dt-9, dv-26, dv-27, dv-28, dv-33, dv-34, dv-17.
- dv-35 and dv-30: until Bora sends the sun photos (open decision #67).
- dv-36: there is no evidence that the tabs are the problem, and relearning costs him.
- New features: ar-3a/3b/3c and ar-4a/4b.
- ar-1d: the notes are enough at first.
- tp-11 and tp-15.
- tp-21: the legal basis is unverified.
- tp-22, ev-43 and ev-49 part 1.
- The engineering items that are not on hold: ev-17, ev-18, ev-21, ev-51, ev-54.

**Drop:**
- dv-11b: it touches about 45 test files to move one menu row.
- ev-52: a forecast back-test that never reaches a screen.
- ar-9a: Bora knows his feast days.

**Hold now:** put ev-17 through ev-54 on hold as well, so the pre-freeze days are not spent on them. Only `hata-*` items keep running.

## 6. Process: what it produces and what to change

**Measured since 17 Nov:**
- 827 commits on main.
- Of the merged PRs, 145 are record PRs, 122 are docs-only, and at least 16 fix test races.
- `durum.json` is 272 KB, and 92 of its 193 queue (`sirada`) entries are already finished (`tamam`).
- The docs hold 276,815 words of Markdown, against 16,998 lines of app code and 258 e2e specs.

**Changes.** All need Bora's word.

| Change | Expected effect | How to check |
|---|---|---|
| Every item names its farmer task (J/O/W id), the measured before and the target; without these it is not taken | No work without farmer value | Share of merged non-bug PRs that name a task id → 100% |
| Usability gate: no new screen while the J3/J4/J5/J7/J8 budgets are unmet | The chain is fixed before anything is added | New screens during the program = 0 |
| WIP limit: one screen at a time, at most 2 items in flight. Σήμερα changes go into one weekly preview that Bora tests during the timed session. | Less churn; each approval comes with evidence | Today.tsx at most 10 commits a week (now about 34); no new bug on the same component within 7 days of a merge |
| One weekly Turkish decision sheet with at most 5 questions. Wording approvals go to a Greek reader once a month. Answered entries are removed the same day. Internal questions are settled under the existing bug and feature permissions. | Lower load on Bora | At most 10 open entries; at most 2 reports a day |
| One record PR a day, or the record inside the item's own PR | Less reviewer and CI churn | At most 7 record PRs a week (117 in 24–30 Nov) |
| Fix flaky tests by pattern: one sweep to the shared wait helpers (hata-48/49), never loosened | Fewer red mains | At most 1 flake item a week |
| Move finished items out of the queue list | Less to read per run | `durum.json` under 100 KB |

## 7. Success metrics for the program (no tracking)
1. **E2e budgets (PM-5):** taps, scroll px and screens for O2, O4, O5, O7, O8, W1 and W2 only go down. O5 and O8-noon change from «no» to «yes». Missing links drop from 11 to at most 5 (re-run `links-probe.cjs`).
2. **Contradiction tests:** B5, B8, E2 and E3 go to 0. B7 waits for the agronomist.
3. **«Άγνωστο»:** the count on Σήμερα is reported and falls only through real data, never through a default. The «Αρχείο ψεκασμών» counter for the real farm reaches 0 by 20 Dec (Bora reads it).
4. **Monthly timed session on Bora's iPhone:** five tasks with a stopwatch (cut decision, harvest, assign a job, add an order, mark loads), plus «did you need the notebook or a phone call?».
5. **Bora's own weekly count:** mornings when the cut list was sent from Aloni, calls to clarify a job, loading mistakes.
6. **Process:** share of PRs with a task id, open decisions at most 10, Today.tsx commits per week.

## 8. Must not change
- The PHI/REI locks; unsigned rules give information only.
- «Άγνωστο» never counts as 0 or as free, and held plantings never count as supply.
- No dose defaults.
- Records stay append-only with the audit log.
- Workers never see customers, prices or orders.
- Demo data stays isolated.
- No in-app tracking for metrics.
- The REI line at the top of Σήμερα and of the worker screen.
- The worker's 10-second undo.
- The register-only freeze from 15 Dec.

## 9. Questions only Bora can answer
1. Where do you type the daily orders today: in Κλούβες, in Aloni «Πελάτες», or in both? (open decision #25)
2. Besides spraying and cutting, which jobs do you give workers each week (weeding, cleaning, irrigation)? How often, and does the worker need to tick them done?
3. What time do the loads leave, and who loads them? After loading, do you need to record anything (delivered, crates returned, refused)? (open decision #66)

---

**Summary (≤200 words):** Aloni already shows safety well. REI and PHI status cost 0–1 taps (O1, O3, W3), and a harvest updates the store automatically. What costs Bora most is the daily order → cut → load chain:
- 11 of its 21 links are missing.
- The board's «Λείπουν 20» contradicts «Καλύπτεται από την αποθήκη» on the crop sheet.
- Loads cannot be marked after 12:00, and there is no «loaded» or «delivered» state on the dispatch card.
- Non-spray jobs cannot be assigned, even though the database allows other job kinds.
- The harvest confirmation appears 983 px above the screen.

Eight ranked proposals connect existing screens and data. The first is an e2e task-budget ratchet plus a monthly timed session with Bora, to measure everything else. The queue top 15 holds 10 existing items and 5 new ones. The held list says what to merge, defer and drop; ev-17 through ev-54 should be held too, because the scheduler would otherwise pick them next.

On process: 876 PRs in 15 days, but record and docs-only PRs were 52% in 24–30 Nov and Today.tsx changed 72 times. About 59 decisions wait for Bora. The changes proposed are a farmer-task field and budget on every item, a usability gate, a WIP limit, a weekly sheet of at most 5 decisions, and a daily record PR. There are 3 questions for Bora: where he types orders, which non-spray jobs he assigns, and what happens after loading.
