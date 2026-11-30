# Team meeting 2026-11-30: minutes

Chair: Claude (sağ kol, main session). Read-only meeting on `main` 7db392a (#784); queue read at 63d9e9c (#785, which queued hata-5 from this meeting's worker paper). Nothing in production or Supabase was touched; every probe ran on a local build with the Demo farm (fictional data).

Inputs, copied verbatim under [papers/](papers/):

| Paper | Seat | File |
|---|---|---|
| 1 | Farmer advocate (Bora + 5–10 pilot growers) | [papers/1-farmer.md](papers/1-farmer.md) |
| 2 | Worker advocate (Hindi-speaking seasonal workers) | [papers/2-worker.md](papers/2-worker.md) |
| 3 | UX/UI designer | [papers/3-design.md](papers/3-design.md) |
| 4 | Reliability / QA (failing probes) | [papers/4-reliability.md](papers/4-reliability.md) |
| 5 | Product, compliance and trust | [papers/5-product.md](papers/5-product.md) |
| R2 | Second-round research (areas A–D, F, G) | [papers/research2-REPORT.md](papers/research2-REPORT.md) |
| DR | Deep-research run wj2xla3x1 (only Medhi et al. 2011 verified) | [papers/research-deep-wj2xla3x1.md](papers/research-deep-wj2xla3x1.md) |

Screenshots (10 of the papers' ~70) are in [shots/](shots/); each file name keeps the paper's own name.

**Evidence rule used by the chair.** A code fact verified on main beats a research claim. Two research/paper claims were overturned this way:
- Research2 B2 and paper 1 F10 say the app «never calls `navigator.storage.persist()`». Paper 4 verified that it IS called at every start (`app/src/db/index.ts:47`) and again on the first standalone start (`:49`), and `persisted()` is shown in Backup (`backup/warnings.ts`). The chair re-read `db/index.ts:45-49` at 63d9e9c: confirmed. F10 is reduced to the backup-age reminder (tp-2).
- Paper 5 §0.3/G2 says the worker «Έγινε» records no start time, so every worker spray carries `missing_start_time`. At 63d9e9c `WorkerApp.tsx:78` says the start is REQUIRED and never pre-filled, and `:127-128` refuses a missing start (ev-27, #727, merged). Paper 2 measured the same (3 taps incl. a start chip). G2 is superseded; the counter concern (C4) stays for the other causes (tp-3).

## Attendees
1. Farmer advocate · 2. Worker advocate · 3. UX/UI designer · 4. Reliability / QA · 5. Product, compliance and trust. Chair: sağ kol. Bora was not present; his decisions are collected in [BORA.md](BORA.md) (Turkish).

## Agenda
1. Data safety and reliability (bugs with failing probes)
2. The 2027 spray register (Μητρώο) and the 31 December deadline
3. The morning screen (Σήμερα) and the cut list
4. The spray form
5. The worker screen
6. Outdoor legibility and visual consistency
7. Information architecture: tabs and the add buttons
8. Trust, privacy and GDPR
9. Scope: «measure before building more»
10. Pilots with neighbouring growers
11. Items that need SQL

## 1. Data safety and reliability
**Positions.** Reliability (4) brought 7 confirmed bugs, each with a red probe (P1: R3 photos never uploaded after go-live, R10 worker phone becomes the owner app, R5 wait ends shown a day early; P2: R1 no request timeout, R2 signed-out chip stays calm, R6 phone clock opens the harvest gate, R7 double tap writes two amending rows). No P0. Worker (2) brought the frozen end time of «Έγινε» (P0; already queued as hata-5 by #785), «sent» and «waiting» looking identical, and a silently ignored observation. Farmer (1) put data loss first among the reasons a grower stops. Product (5): until LIVE, the legal record lives in one iPhone browser store.
**Agreed.** All 7 R-bugs plus the worker bugs are «hata» (app only, no SQL) and go in front of every design item, ordered by harm: R10, R3, R5, the worker re-entry line, R1, R2, R7, R6 detection, then honesty/wording bugs. Re-confirmed but already queued (not re-queued): D3 → ev-31, D11 → ev-38 (SQL), D12 → ev-51.
**Disagreed.** Farmer F10 («persist never called») vs reliability (it is called): settled by code, see the evidence rule. R6: reliability wants the harvest gate kept closed on a suspect clock; product warns that a new red sentence is a Greek term and a gate change is a safety behaviour.
**Decision.** Queue hata-6 … hata-17 (safety/data block). R6 is split: detection logic only now (hata-13, no screen text, no gate change); the warning text and «keep the gate closed» go to Bora (tp-18).

## 2. The 2027 register (Μητρώο) and 31 December
**Positions.** Product: the register is ready in code (machine CSV/JSON, warnings file, Greek PDF marked ΠΡΟΣΧΕΔΙΟ, fill-in counter), but nothing proves Bora's real sprays are in it; nobody outside the team has read the files; three crops have no EPPO code; Greek national format and «use type» are unverified. Farmer: the fill-in list repeats the same missing number per record (F7); nothing exists to take to the agronomist (F8). Product C4: a counter that never reaches zero teaches «ignore it».
**Agreed.** Team builds, under the 2026-11-28 feature delegation: backup-age line (tp-2), counter split «you can fix» vs «needs agronomist» (tp-3), fill-in grouped by cause (tp-4), `missing_holder` warning (tp-5), export filter by application year with a 31 Dec 23:30 test (tp-6). None invents a value.
**Left to Bora.** Real 2026 sprays typed by 20 Dec; one meeting where the agronomist reads the CSV + PDF and signs rules/labels; backups and exports off the phone; EPPO for 3 crops, tunnels (use type), national format, alternative location id; the agronomist sheet (tp-13, wording and process); a freeze rule from 15 Dec.

## 3. Σήμερα and the cut list
**Positions.** Farmer: at 05:00 the top card is a data gap («Άγνωστη αναμονή»), the free cuts are folded and tomorrow's shortages sit near the bottom. Designer: the first 812 px hold no free cut and no job; the cut block order is inverted against PLAN §5; the height budget alone is the wrong target. Product: an «άγνωστο» budget on Σήμερα.
**Agreed.** The inverted cut block is a defect, not a redesign: free rows open and first, blocked rows behind the existing count row, no new component or text (hata-18). A first-screen contract test joins dv-1's ratchet (dv-29). The «77 … ανά ημέρα» caption is wrong (hata-22). Ranking of the urgent card stays in dv-7's scope (queued) and is shown to Bora as a preview.
**Disagreed.** Farmer classed «77 ανά ημέρα» as design (fold into dv-16); the chair classed it a bug because the label states a false fact. Designer wanted the splash removal «now»: it is already in dt-1 (ev-20 merged into it); not re-queued.
**Decision.** hata-18, hata-22, dv-29.

## 4. The spray form
**Positions.** Farmer: the form let him spray the only free spinach with 20 crates ordered for tomorrow and said nothing (F5); one tank on three crops means three full forms (F6). Designer: the spray form is the legal record and the worst form (58 controls, tiles not grouped by field, dose before its unit, tab bar visible, sticky button over tiles); migrate it first.
**Agreed.** F5 as a plain information line (signed PHI and stored orders only, no block, no buffer, no [SET] value; unknown = «άγνωστο») → tp-7. F6 as «same mix on another crop» with the dose never carried over → tp-8. Spray form first in the form migration → dv-31 (preview).
**Disagreed.** ev-36 (engine PHI-GUARD forward trigger) needs an agronomist buffer; tp-7 must not become ev-36 by the back door. Recorded as a scope limit on tp-7.

## 5. The worker screen
**Positions.** Worker: first own job at 1,238 px; own-job card leads with a Latin product name; language button reads «EL»; 25 % of the letters on the Hindi view are Greek; missing hi keys `ui.rec.today`/`ui.rec.title`; no «Δεν έγινε» on the real farm; destination required from a worker who does not know it; dose per στρέμμα while she mixes per tank; masculine and pejorative Hindi forms; no voice. Farmer: the worker screen has no re-entry line (F11) and no tank amount (F12). Research (DR): only Medhi et al. 2011 is verified (graphical cues, voice, local language, flat navigation, numbers-only input, human onboarding), as direction, not proof.
**Agreed.** The missing re-entry line is a safety gap: lift only the REI block out of dv-22 as its own slice (tp-1, signed labels only, unknown = «άγνωστο»). Bugs hata-14, hata-17, hata-25, hata-26 (dead «Έξοδος» for a real worker). Card order (crop · field first, product second), globe + native-name language button, observation kind icons and a 16 px (Hindi 18 px) worker text floor → dv-32 (preview). A first-day checklist for Bora in RUNBOOK (tp-10).
**Left to Bora.** Voice prompts, native Hindi review, field names for Hindi readers, harvest destination optional, tank amount from his own saved calculation, «Δεν έγινε» (SQL), who may take a spray job (training certificate, unverified), whether a worker sees her own crate count (C5/P19).
**Disagreed.** Whether tp-1 needs a preview: worker seat says «only if the layout changes»; the chair ruled no preview (it is not a dv/dt item, YONETICI «Preview scope» 2026-11-29), but before/after images go in the PR and the evening list.

## 6. Outdoor legibility and visual consistency
**Positions.** Designer: under the glare filter brand green, the hero, the red Επανείσοδος bar and the dark buttons collapse into one grey; «Φως ημέρας» is three taps deep and changes almost nothing; one lock icon has several meanings; rings show «14» with no unit; 10 consistency rules and a 15-point QA checklist for the bekçi. Worker: no full-sun test on a real iPhone yet (research D6: 7:1 may not suffice).
**Agreed.** Every status gets icon + word + shape (colour fourth), rings carry number + unit, the selected tab gets an ink pill → dv-30 (preview; dt-6 stays and is referenced). Ρυθμίσεις rule list compaction → dv-33 (the glued name+sentence is a bug now: hata-23). Crop page loses its weather grid → dv-34. A full-sun test on Bora's iPhone is asked of Bora (BORA.md).
**Left to Bora.** Sun mode as an outline mode with a sun icon in the app bar, and whether brand green may stay a button colour (dv-35). The 10 consistency rules go into `kurallar.md` only through `/denetim` with Bora's word.

## 7. Information architecture
**Positions.** Designer: Φυτά and Χωράφια show the same plantings sorted two ways; records (the main adoption reason, research2 C4) are buried in Άλλα; proposes 5 tabs with Χωράφια + toggle and an «Αρχείο» tab, and one «+» sheet instead of the button pair + FAB that Bora kept on 2026-11-28. Farmer: supports anything that puts the crates first. Product: no objection; register first.
**Disagreed.** The «+» sheet reverses a choice Bora made two days ago; the chair will re-ask him once with the numbers (pair 104 px; FAB overlaps the register line, hata-4), not decide.
**Decision.** dv-36 (tabs) and dv-37 («+» sheet) queued as `bora-bekliyor`.

## 8. Trust, privacy and GDPR
**Positions.** Product: the worker privacy text in the app shows the lawyer's draft note «[Προς έλεγχο από δικηγόρο: …]» (verified by the chair in `el.json`, `en.json`, `tr.json` `info.privacy.body`); the notice promises «Other data is deleted when the working relationship ends» and no code doing it was found (unverified); the full notice has no Hindi version; `ui.sheet.cut.free.why` may over-claim a signed label (T2, to verify); unsourced crop guide text reads as advice (T1). Worker: no per-worker ranking; working-time data only for the register.
**Agreed.** hata-15 (no bracketed draft note in any user string, with a test), hata-16 (verify the deletion promise; build the phone part if missing; stop at SQL), hata-9 (verify T2). Never: per-worker speed, ranking or location.
**Left to Bora.** Lawyer review and full Hindi notice (tp-20), crop guide text labelling (T1), per-worker targets as monitoring (C5).

## 9. Scope: «measure before building more»
**Positions.** Product: 70+ screens, usability 5.5/10 on 2026-11-28; start a monthly 20-minute check on Bora's iPhone (Greek SUS with a sourced validated wording, 5 timed tasks), workers every 2 months (task success only, nothing stored per worker); park features that serve neither the 2027 register, the morning cut nor the order→harvest→label chain. Nobody disagreed.
**Decision.** Measurement plan files (tp-9). Moved to `ertelendi` with a note (not deleted): ar-7a, ar-7b (dew/frost vs forecast), ar-8a, ar-8b (water), ar-9a (feast-day strip), ar-10a (seeds to buy), ev-52 (forecast back-test). They come back after the first two measurement rounds.

## 10. Pilots
**Positions.** Product: before the first neighbour, a data agreement (each farm controller, Aloni operator processor), an operator rule so Bora cannot read neighbours' prices/customers/sprays, an exit promise, in-person onboarding, a support channel, final legal texts, licences, Demo separation on a fresh phone. Farmer: pilot growers have no Κλούβες app; ar-6a's answer decides pilot readiness; «your data leaves with you».
**Decision.** All left to Bora (BORA.md group 4); no code queued.

## 11. Items that need SQL
Hourly wind/gust read path (tp-11; the phone text `ui.weather.hourly.why` says the server keeps daily values only, which is untrue since `weather_hourly` exists), «Δεν έγινε» on the real farm (tp-12), plus already-waiting ev-38, ev-46, ar-1d, q-2b, ev-8. All `bora-bekliyor`; the team writes the file and a red test with real `authenticated` roles only after his word; only Bora applies.

## Findings (merged, de-duplicated)
Source ids: paper number + the paper's own id (e.g. 4:P1-b = reliability P1-b; 1:F1 = farmer F1). Class: hata · özellik · tasarım · Bora. «—» in Queue = not queued (refuted or already covered as named).

| Id | Finding | Sources | Class | Sev. | Queue |
|---|---|---|---|---|---|
| M01 | Worker «Έγινε» end time frozen at screen open | 2:C1/P1 | hata | P0 | hata-5 (#785) |
| M02 | Worker phone becomes the owner app when the session dies | 4:P1-b (R10) | hata | P1 | hata-6 |
| M03 | Photos after go-live never uploaded, shown «sent» | 4:P1-a (R3) | hata | P1 | hata-7 |
| M04 | Wait end shown a day early (UTC date of an instant) | 4:P1-c (R5) | hata | P1 | hata-8 |
| M05 | «free» sentence may over-claim a signed label | 5:T2 | hata (verify) | P1 if true | hata-9 |
| M06 | No re-entry line on the worker screen | 1:F11; 2 (dv-22); 3:§2 | özellik (safety) | P1 | tp-1 |
| M07 | Request without timeout blocks every later sync round | 4:P2-a (R1); R2:A1 | hata | P2 | hata-10 |
| M08 | Signed out with records waiting: calm chip; sign-out does not warn | 4:P2-b (R2); R2:A2 | hata | P2 | hata-11 |
| M09 | Double tap writes two amending rows (+5 unguarded buttons) | 4:P2-d (R7) | hata | P2 | hata-12 |
| M10 | Phone clock alone opens the harvest gate | 4:P2-c (R6); R2:B8 | hata + Bora | P2 | hata-13, tp-18 |
| M11 | Worker «sent» and «waiting» look the same; no offline line | 2:C2/P2 | hata | P2 | hata-14 |
| M12 | Lawyer draft note shown in the privacy notice | 5:§0.4, C6 | hata | P2 | hata-15 |
| M13 | Data-deletion promise with no code found | 5:§2c | hata (verify) | P2 | hata-16 |
| M14 | Observation without a field silently ignored | 2:C7/P3 | hata | P2 | hata-17 |
| M15 | FAB covers the register line | design review 2026-11-30 | hata | P3 | hata-4 |
| M16 | Σήμερα cut block order inverted | 3:§1.2, §3#1; 1:#1 | hata | P2 | hata-18 |
| M17 | Weekly report «— άγνωστο» jobs duplicate the sprays | 1:F1, #11 | hata | P3 | hata-19 |
| M18 | Orders: partial week compared with a full week | 1:F2, #9 | hata | P3 | hata-20 |
| M19 | Πελάτες «—» for customers with orders on the board | 1:F3, #8 | hata | P3 | hata-21 |
| M20 | «77 … ανά ημέρα» is a 7-day total | 1:F4 | hata | P3 | hata-22 |
| M21 | Ρυθμίσεις rule name and sentence glued (`Notifications.tsx:63`) | 3:§3#5 | hata | P3 | hata-23 |
| M22 | «Έτοιμο και χωρίς σήμα» toast covers the Demo strip | 1:§2; 3:§3 | hata | P3 | hata-24 |
| M23 | Missing hi keys `ui.rec.today`, `ui.rec.title` | 2:C4/P4 | hata | P3 | hata-25 |
| M24 | «Έξοδος» dead on a real worker account | 2:P5 | hata | P3 | hata-26 |
| M25 | Locked chip «Ρόκα άγνωστο» clipped in the harvest form | 3:§3 | hata | P3 | hata-27 |
| M26 | Ταμείο keeps the year chosen at mount past midnight | 4 (minor) | hata | P3 | hata-28 |
| M27 | «φυτεία» used («Όλες οι άλλες φυτείες») | 3:§3 | hata | P3 | — (dt-2) |
| M28 | Splash logo at the bottom of every screen; hyphenated names | 2:C3; 3:§3#4 | hata | P3 | — (dt-1, ev-20) |
| M29 | `persist()` «never called» | 1:F10; R2:B2 | refuted | — | — (code: `db/index.ts:47,49`) |
| M30 | Worker spray has no start time | 5:G2 | superseded | — | — (`WorkerApp.tsx:78,127`; ev-27) |
| M31 | Backup age: «τελευταίο αντίγραφο: ποτέ» with no reminder | 1:F10, #14; 5:G1, C2 | özellik | P1 (data) | tp-2 |
| M32 | Register counter can never reach zero | 5:C4 | özellik | P2 | tp-3 |
| M33 | Fill-in listed per record, not per cause | 1:F7 | özellik | P2 | tp-4 |
| M34 | Holder name/VAT empty without a warning code | 5:G10 | özellik | P2 | tp-5 |
| M35 | 2026 and 2027 uses in one export | 5:G11, C8; 1:§5.10 | özellik | P2 | tp-6 |
| M36 | Spray form silent about tomorrow's orders | 1:F5, #2 | özellik | P2 | tp-7 |
| M37 | Three crops in one tank = three full forms | 1:F6, #3 | özellik | P3 | tp-8 |
| M38 | No measurement of usability | 5:§0.5, §4; R2:D4 | özellik (docs) | — | tp-9 |
| M39 | No human onboarding for workers | 2:P18; DR | özellik (docs) | — | tp-10 |
| M40 | Height budget alone; no first-screen contract | 3:§1.1, R7 | tasarım | — | dv-29 |
| M41 | Statuses collapse under glare; one icon many meanings; ring without unit | 3:§1.3, §1.5, §4.1-3, §4.5 | tasarım | P2 | dv-30 (+dt-6) |
| M42 | Spray form is the worst form | 3:§1.8, §3#7 | tasarım | P2 | dv-31 |
| M43 | Worker card leads with the chemical; «EL» button; text-only kinds; 14 px | 2:P7, P8, P9; 1:F12; 2:§heat | tasarım | P2 | dv-32 |
| M44 | Rules list 918 px | 3:§3#5 | tasarım | P3 | dv-33 |
| M45 | Crop page weather grid with «—» days | 3:§3#9, §4.7 | tasarım | P3 | dv-34 |
| M46 | Sun mode three taps deep, changes little | 3:§1.4, §3#6, §4.4 | Bora | P2 | dv-35 |
| M47 | Φυτά/Χωράφια duplicate; records buried | 3:§1.6, §2 | Bora | — | dv-36 |
| M48 | Button pair + FAB vs one «+» sheet | 3:§2 | Bora | — | dv-37 |
| M49 | Hourly wind/gust not on the phone; text says server has none | 1:F13, #10 | Bora (SQL) | P2 | tp-11 |
| M50 | No «Δεν έγινε» on the real farm | 2:C6/P11 | Bora (SQL) | P2 | tp-12 |
| M51 | Nothing to hand the agronomist | 1:F8, #5; 5:C3, C9 | Bora | P1 | tp-13 |
| M52 | Harvest destination required from the worker | 2:C8/P12 | Bora | P3 | tp-14 |
| M53 | Dose per στρ. while the worker mixes per tank | 1:F12, #13; 2:C11/P15 | Bora | P2 | tp-15 |
| M54 | No voice | 2:P17; DR | Bora | — | tp-16 |
| M55 | Gendered/pejorative Hindi; ″ sign; toast says «job» for every record | 2:C12/P16, §small | Bora | P3 | tp-17 |
| M56 | Clock warning wording and gate | 4:R6 | Bora | P2 | tp-18 |
| M57 | Field names unreadable in Hindi | 2:C4/P10 | Bora | P2 | tp-19 |
| M58 | Full privacy notice not in Hindi; lawyer review | 5:§0.4, §2c | Bora | P2 | tp-20 |
| M59 | Real sprays in the app; inspector dry-run; off-phone exports | 5:§0.1, §0.2, G1, C3 | Bora | P1 | bekleyen_kararlar |
| M60 | EPPO for 3 crops, use type, national format, alt. location id | 5:G3, G4, G5, G8 | Bora/agronomist | P2 | bekleyen_kararlar |
| M61 | Pilot operator separation, data agreement, exit | 5:§5, C1; 1:§5.9; R2:A9, D8 | Bora | — | bekleyen_kararlar |
| M62 | Per-worker targets / crate counts as monitoring | 5:C5; 2:P19, §working-time | Bora | — | bekleyen_kararlar |
| M63 | Who may take a spray job; PPE from signed labels | 2:§licence, §PPE | Bora | — | bekleyen_kararlar |
| M64 | Freeze rule from 15 Dec | 5:C10 | Bora | — | bekleyen_kararlar |
| M65 | Consistency rules R1–R10 and bekçi design checklist | 3:§5, §6 | Bora (denetim) | — | bekleyen_kararlar |
| M66 | Unsourced crop guide text | 5:T1 | Bora (term) | — | bekleyen_kararlar |
| M67 | «Έγινε» for recurring jobs and cutting | 2:C10/P14 | Bora | — | bekleyen_kararlar |
| M68 | Crates on loan, ΕΛΓΑ claims, sprayer/operator, invoices, returns | 1:§5.1-5 | Bora | — | bekleyen_kararlar |
| M69 | Urgent card ranks a data gap above the crates | 1:F14 | tasarım | — | — (dv-7 scope) |
| M70 | Ταμείο lump sums; «1.250,50» cannot be typed | 1:F15 | — | — | — (ar-5a/5b, ev-49, ev-43) |

## What the meeting did not decide
- Any label value, dose, PHI/REI, [SET] threshold or EPPO code (safety rules 1–3).
- Any Greek term outside `docs/i18n/glossary-el.md`: items say «existing keys, else `bekleyen_kararlar`».
- Any reorder of the design-plan dependencies in PLAN.md §8.
- Legal facts marked [unverified] in paper 5 (30-day transfer article, national format, 2025/2203 text).

## Queue changes (this meeting)
Two docs-only PRs change `takimlar/aloni-gelistirme/durum.json`: (A) hata-6 … hata-28 and tp-1 … tp-6 after hata-5 (hata-4 keeps its place between the safety block and the visible bugs); (B) tp-7 … tp-10 before ar-1a, dv-29 … dv-34 after dv-28, the `bora-bekliyor` items (dv-35 … dv-37, tp-11 … tp-20) at the end, one `bekleyen_kararlar` line each, and seven items moved to `ertelendi`. Bora's summary: [BORA.md](BORA.md).
