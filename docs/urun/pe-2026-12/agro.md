# Agronomist perspective: safety and compliance visibility (pe-1)

## 1. Verdict

- **Helps most today:** the gates are strict and honest. Unknown means closed. There is no override. A hold on Σήμερα is a red line with a date and time. The spray record marks every weak label.
- **Costs most:** on parcel Πευκάκια, one screen gives two answers. The REI line says "re-entry until Sat 09:00", and below it Κόλιανδρο on the same parcel is «ελεύθερη» and can be harvested.
- **Also costly:** the REI wording is ambiguous in el/en, and holds and unknowns sit below a fold.

## 2. Findings

**F1. A parcel under REI, and a planting on it shown «ελεύθερη» and open to harvest.**
- **Evidence:** today-inventory rows 16 (y 264) and 29 (y 877); bugs.md B7; duplicates D9; shots/diag-harvest-koliandro-pefkakia.png.
- **What the code does:**
  - The REI line is parcel-wide. `reiToday` calls `reiLockParcel`, which scans every planting on the parcel (app/src/summary/rei.ts:21–25; app/src/spray/harvest.ts:106–122).
  - «ελεύθερη» comes from `cutToday` → `harvestGate` (cutlist.ts:36–38; Today.tsx:88). `harvestGate` looks only at sprays whose job is linked to that planting (harvest.ts:37, 43). Today's spray is linked to Σπανάκι, so Κόλιανδρο is "ok".
  - The owner harvest form and the worker harvest tab use the same gate (HarvestForm.tsx:47, 66; WorkerApp.tsx:249). By code, `buildHarvest` saves the record (harvest.ts:78–82). The evidence run did not press save.
  - The server agrees with the phone. `private.planting_gate` joins only that planting's `job_plantings` (0032_planting_gate.sql:16–18, 31), and `check_harvest_phi` accepts the harvest (:44–46). `harvest_conflicts` uses the same gate (:121), so the record will show no conflict afterwards.
  - Supply counts the planting as ready (orders/available.ts:26).
  - The same app treats Πευκάκια as closed for a worker's «Έγινε». `lockOf` → `reiLockJob` → `reiLockParcel` is parcel-wide (WorkerApp.tsx:113).
- **Judgement against the app's own documents:**
  - RULES.md REI says: "a High alert on the parcel … Assigning harvest or field work before reentry_at is blocked. A label PPE exception needs an explicit acknowledgement."
  - DECISIONS 2026-11-18 (B2) and harvest.ts:49 say: "a harvest means entering the field".
  - "Do not automate" forbids releasing "a harvest … during [an REI]".
  - The scope (whole parcel, or treated planting plus a drift buffer, which RULES marks [SET]) was never decided. It was parked as OW-26 (beta 2026-11-19, "Deferred, agronomist"), 3-engine E7, and queue **ev-37** (`bora-bekliyor`). app/tests/unit/spray.test.ts:177 locks the per-planting behaviour.
  - The app has no PPE acknowledgement, so "harvest during REI with PPE" cannot be the reason for the current behaviour.
- **Classification:**
  - **Misleading wording, certain:** two answers for one parcel on one screen.
  - **Policy question for the real agronomist (ev-37), with a high safety-defect risk.** If the REI covers the parcel, both gates (phone and server) release a harvest during an REI, and the conflict list stays silent.
  - The undecided drift buffer is a missing value that the gate currently resolves to the permissive side. That runs against the app's own principle that a missing value means blocked.
- **Who it hurts:** workers (exposure), Bora (record and inspection), clients.
- **How often:** every spray day on a parcel with more than one planting, for as long as the REI runs.

**F2. The REI wording at first glance can be read as permission.**
- **Evidence:** today-inventory row 16; language-samples #5 and its terms list; el.json:330 compared with :452; hi.json and tr.json.
- el «Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00» and en «Re-entry until …» are ambiguous.
- tr («… sonrası»), hi («… तक नहीं») and the app's own worker chip («Μην μπείτε στο χωράφι μέχρι {d}») say it plainly.
- The same moment is written three ways: «έως», «μετά τις» and «από» (duplicates E3).
- **Who:** Greek-reading workers and Bora. **How often:** daily while an REI runs.

**F3. Holds and unknowns are below the fold; the free list takes the first screen.**
- Of the first 755 px, safety rows get 123 px and harvest/cut rows get 245 px (today-inventory totals).
- The «6 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» fold starts at y 1047 and is closed. The 4 PHI end times and the 2nd unknown (Πράσο Ανατολικό) are only inside it.
- The urgent line shows 1 of the 2 unknowns.
- O1-B needs 4 scrolls (618 px) and 1 tap.
- In code, the free rows come first and open, and the rest is folded (Today.tsx:126–136). The old comment at :117 still describes the opposite design: holds first, never folded.
- **Mitigation:** the harvest form blocks these plantings, so this is a visibility gap, not a gate gap.
- **Who:** Bora. **How often:** daily.

**F4. An unknown REI is invisible after the spray day.**
- rei.ts:23–25 shows an "unknown" line only on the day of the spray.
- Ράχη (unsigned label) and Ανατολικό (incomplete label) therefore have no line on Σήμερα or on the worker screen. The same app treats them as closed: «Έγινε» is blocked, and the job chip says «μην μπείτε» (el.json:453).
- W3: "safe is shown only as the absence of a line".
- **Who:** workers. **How often:** daily while any label is unsigned.

**F5. On the worker screen, the REI block is only on the jobs tab.**
- The block is in the jobs tab only (WorkerApp.tsx:184); the harvest tab does not have it.
- Until the privacy card is acknowledged, the block sits about 1,080 px down (estimate from shots/worker-jobs-el-full.png). W3 (card acknowledged) needs 0 scrolls.
- There is no PPE line (open decision in durum `bekleyen_kararlar`, meeting 2026-11-30).
- **Who:** workers. **How often:** the privacy card is a first-use cost; the missing block on the harvest tab costs every harvest.

**F6. «Ίδια με την ετικέτα» is offered for unsigned and BLOCKED labels.**
- **Evidence:** B10; scenarios O6-unsigned and O6-incomplete; SprayForm.tsx:149; JobForm.tsx:61.
- The card says «ΑΠΟΚΛΕΙΣΜΕΝΟ … δεν μπορεί να χρησιμοποιηθεί» directly above a button that copies that label's dose.
- The queue text for dv-25 already says the shortcut is for signed single values only.
- No rule is broken (recording is never refused, and the record is flagged), but the screen contradicts itself and drifts towards a prefilled dose.
- **How often:** weekly.

**F7. Unknown waits are printed as blanks.**
- In the register, an unknown PHI or REI prints as an empty cell (export/register.ts:33), while a missing registration number prints «λείπει» (:31).
- The parcel timeline leaves out unknown waits (DECISIONS 2026-11-20, UX1 step 3).
- An empty «Επανείσοδος από» reads as "no restriction".
- **Who:** an inspector, and Bora. **How often:** rare, but high stakes.

**F8. The register needs rework after entry.**
- All 10 demo records need completion (E8: registration number, ΟΣΔΕ code, start time, BBCH; shots/screen-register-first.png).
- The spray form marks BBCH «(προαιρετικό)» (el.json:630), yet the register counts it as an Annex gap (export/machine.ts:64, 74). Each later fix is a correction row with a reason.
- O6 itself is solid: signature state, the missing registration number warning, flags, the late/over-limit/off-label-dose reasons, «Δεν ξέρω» rather than 0 for quantity, ΠΡΟΣΧΕΔΙΟ and a signature line.
- Against the app's own spec (TECH-SPEC §127; RULES "Data the farmer must enter", item 5), the record has no target (εχθρός/ασθένεια), no sprayer and no weather. Whether the inspection needs them is unknown (CLAUDE.md open decision "official inspection template").
- **How often:** weekly.

**F9. Missing values are otherwise honest.**
- Missing weather shows «—» (WeatherCard.tsx:37). An unknown quantity is flagged. Unknown PHI shows «Λείπει αναμονή» or «άγνωστο». There is no spray-window verdict, which is correct while SPRAY-WIN is [SET] (O11).
- **Exceptions:**
  - F1, F4 and F7.
  - The cut sheet shows PHI ends without the time («Παρ 4 Δεκ»; sheet-cut-all.png).
  - «ελεύθερη» for a planting never sprayed really means "no spray recorded in the app". On the real farm that is only as good as the records, and Bora's real 2026 sprays are due by 20 Dec (durum `bekleyen_kararlar`).

## 3. Proposals (ranked)

**P1. Remove the Πευκάκια contradiction now and get ev-37 answered. No gate change in this programme.**
- **Benefit:**
  - Display only. A planting on a parcel with a running or unknown REI never shows «ελεύθερη». It shows the parcel's existing REI text (`ReiLines`), on Σήμερα, in the cut sheet and on the owner and worker harvest chips.
  - Baseline: «ελεύθερη» at y 877 under a red REI line at y 264.
  - If the agronomist rules "whole parcel", the gate change goes through the normal rule process: phone, a new migration, a red test with real roles, independent review.
- **Rough cost:** S (display); M for the later gate change.
- **Risks:** a warning that does not block can teach people to ignore red, so time-box the decision. Offline unaffected.
- **Success:** an e2e test on the season Demo at 12:30: no «ελεύθερη» for any planting on a parcel that has a `rei-line`, and no existing test loosened.
- **Queue:** ev-37 (OW-26, E7).

**P2. Make the REI line read as a ban, in one wording everywhere.**
- **Benefit:** no reading error at first glance; 0 taps. Use the app's existing explicit phrasing (worker.lock.running) instead of «Επανείσοδος έως», and unify «έως/από/μετά τις» (E3).
- **Rough cost:** S.
- **Risks:** Greek rule 5 (glossary). Bora approves the wording. The Hindi is already explicit.
- **Success:**
  - In a read-aloud test on the iPhone, Bora and one worker both say "do not enter before Sat 09:00".
  - A string test: no REI line uses a bare «έως».
- **Queue:** ev-47.

**P3. Put the hold/unknown count on the first screen.**
- **Benefit:** move the existing count row (y 1047) above the free list, keeping the fold. O1-B: 4 scrolls (618 px) → 0 scrolls; the second unknown becomes reachable without scrolling.
- **Rough cost:** S.
- **Risks:** none for safety. The dv-8 order changes, so Bora must agree; update the screen-heights ratchet.
- **Success:** e2e at 375×812, season Demo, 12:30: `today-held`, `rei-today` and `urgent` all end at or above 755 px.
- **Queue:** dv-8 (follow-up).

**P4. Make worker REI visibility complete.**
- **Benefit:**
  - Show the REI block on the harvest tab too, and above the privacy card.
  - List fields whose re-entry period is unknown with the existing «Επανείσοδος: άγνωστο», matching the closed «Έγινε». W3: Ράχη and Ανατολικό go from "absent" to 1 line each.
- **Rough cost:** S.
- **Risks:** the unknown lines stay every day until the labels are signed (alarm fatigue); how long they should stay waits for Q2.
- **Success:** e2e on the worker harvest tab shows the Πευκάκια line, and the worker screen shows the Ράχη line.
- **Queue:** dv-22 (on hold).

**P5. Offer «Ίδια με την ετικέτα» only for signed labels.**
- **Benefit:** the contradiction in B10 disappears. O6 (signed) is unchanged at 0 characters; O6-unsigned needs about 4 typed characters (≈1.1 s KLM).
- **Rough cost:** S.
- **Risks:** none for safety.
- **Success:** e2e: the button is absent in O6-unsigned and O6-incomplete and present in O6. The dose-shortcut test passes unchanged.
- **Queue:** dv-25 (on hold; its text already says this).

**P6. Print unknown waits as «λείπει» in the register (screen and print).**
- **Benefit:** an inspector cannot misread a blank. The machine CSV stays as it is.
- **Rough cost:** S.
- **Risks:** this reverses a 2026-11-17 decision, so Bora and the agronomist decide.
- **Success:** a print test shows «λείπει» in both columns for every record with an unknown wait; the CSV is byte-identical.
- **Queue:** none.

**P7. Ask for register fields at entry, still optional.**
- **Benefit:** mark BBCH «χρειάζεται για τον έλεγχο» (an existing pattern) so fewer correction rows are needed later.
- **Rough cost:** S.
- **Risks:** recording is never refused (DECISIONS B1).
- **Success:** in a timed session, Bora enters 3 real sprays and the Σήμερα register count does not rise, apart from the codes that need a source.
- **Queue:** ev-40; `bekleyen_kararlar` ar-2a.

## 4. Must not change (and constraints for any redesign of Σήμερα)

**Always at first glance (top 755 px at 375×812):**
- every running REI line, with day and time;
- an unknown-REI line;
- the count of PHI holds and of unknown waits, with unknowns marked differently because they need an action;
- at least the most urgent unknown;
- today's wind, gust and rain as numbers.

**Never:**
- merge REI into the PHI count or into a general "warnings" fold;
- put an REI line behind a tap;
- recolour blocked (red) or unknown (amber) to neutral or green;
- show green «ελεύθερη» on a parcel with an REI line;
- show unknown as 0, a bare blank or "free";
- drop the time from a PHI or REI end;
- add a dismiss, "mark safe" or "seen" control to holds;
- show a spray-window verdict while SPRAY-WIN is [SET];
- remove ΠΡΟΣΧΕΔΙΟ or the signature line from the register.

**Safe to fold:**
- the list of PHI holds with known ends, if the count stays visible;
- the free rows beyond the count;
- the 5-day strip;
- «Τι έγινε σήμερα» and «Αναλυτικά»;
- the register line (it can move lower but stays on Σήμερα).

**Unchanged:** both gates (phone and server), "unknown = closed", the append-only records, the label sign-off model, and the server gate as the single source of truth.

**"Do not automate": the guards each likely "less effort" idea needs**

| Idea | Crosses the list? | Guard |
|---|---|---|
| One-tap cut from a Σήμερα row | Not by itself | Free rows only. Opens the existing form with crates and «Ποιος έκοψε» empty. The gate is rechecked at save on "now", and the server trigger stays. Never from held or unknown rows, nor (until ev-37) from a parcel with an REI line. |
| Repeat or prefill the last spray | Yes, if product, dose or mix is prefilled | Product picked every time. Dose stays empty unless the user taps the copy from a signed label (tp-8 already keeps dose empty). |
| Suggested or sorted products | Only if it ranks or preselects | Order by label state only. No preselection, no "recommended". Blocked products stay listed and marked. |
| Auto «Έγινε» for planned sprays | Yes: a record of an act nobody confirmed | Never. A person confirms; the time comes from the clock at that moment (hata-5). |
| Hide or "mark safe" a hold or REI | Yes: it releases a task during an REI | No dismiss; the line ends only when the time passes. |
| "OK to spray" chip from the weather | Yes, while [SET] (rule 3) | Numbers only. |
| Fill a missing PHI, REI or dose from another crop, season or default | Yes (rule 1) | Never. |
| "Sign all labels" / register "ready to submit" | Yes | One label at a time, with the agronomist's name and date. The register stays ΠΡΟΣΧΕΔΙΟ. |
| Automatic shortfall message to clients | Yes: commits volumes | Text to copy only; a person sends it. |

## 5. Questions only Bora's agronomist can answer

1. **(ev-37)** When one planting is sprayed, does the REI close the whole parcel for entry and harvest, or only the treated strip plus a drift buffer? Is entering during an REI with PPE ever allowed on this farm, and with what acknowledgement?
2. For a spray whose REI is unknown (unsigned or missing label), how long must workers stay out? RULES says "until dry plus [SET] h". Until then, should the worker screen show the field as closed every day?
3. For the Greek inspection: are target, sprayer and weather required on the record, and should unknown waits print as «λείπει» rather than blank?

No production access, no commits, no Supabase tools, and no other reviewer folders were read.