# 5 – Product, compliance and trust (team meeting, 2026-11-30)

Lead: product / compliance / trust. Repo read at `main` 7db392a (read-only, nothing edited). Inputs: research2/REPORT.md §C, D, F (2026-11-30); docs/research/2026-11-28-product-research.md (R1); deep-research run wj2xla3x1 (only Medhi et al. 2011 verified; every other area **unverified**); CLAUDE.md, TECH-SPEC, RULES, COSTS-COMPLIANCE, FINANCE-AND-GROWTH-PLAN, DECISIONS (last 20), durum.json, `app/src/export/*`, `app/src/i18n/*.json`, `docs/compliance/*`.
Evidence levels as in REPORT.md. **No legal fact, number or label value below is new**; anything not read in a primary source is marked [unverified]. Classes: **hata** (bug) · **özellik** (feature) · **tasarım** (design) · **Bora kararı** (needs Bora / agronomist / lawyer).

## 0. Top 5 (for the meeting)

1. **The 2027 register is ready in code, but nothing proves Bora's real sprays are in it.** LIVE sync is off (docs/STATUS.md: «kod hazır, LIVE kapalı; gerçek hesapla denenmedi»), so every real record lives in one iPhone's browser storage. In 32 days the legal record depends on that phone plus manual backups. Smallest step: a Bora checklist «by 20 Dec: every 2026 spray typed, Μητρώο counter at 0, machine CSV + PDF exported and saved off the phone». **Bora kararı**.
2. **Dry-run the register with the agronomist before 1 Jan.** Nobody outside the team has opened the machine CSV/JSON or the PDF. One meeting: he reads the files and says what an inspector asks for. **Bora kararı** (no code).
3. **Worker-done sprays always miss the start time** (`missing_start_time`: the worker's «Έγινε» knows only the end). So the Μητρώο counter can never reach 0 while workers spray. ev-27 (quick start-time chips) should move up next to ar-2. **hata/özellik**, queued ev-27.
4. **The worker privacy text shown in the app contains the lawyer note** «[Προς έλεγχο από δικηγόρο: …]» (`info.privacy.body`, el/en/tr). It is a draft shown as final. Also: the full notice has no Hindi version (only the short `worker.data.*` note does). **hata** (brackets) + **Bora kararı** (lawyer review, Hindi full text).
5. **Measure before building more.** The app has 70+ screens; usability was scored 5.5/10 on 2026-11-28. Start a monthly 20-minute check on Bora's iPhone (Greek SUS + 5 timed tasks, §4). Park every feature that does not serve the 2027 register, the morning cut, or the order→harvest→label chain until the first two rounds of numbers are in. **tasarım**.

## 1. Feature portfolio

| Feature (where) | Verdict | Reason | Evidence | Queue / class |
|---|---|---|---|---|
| Spray register: machine CSV/JSON, warnings file, Greek PDF, fill-in counter (`export/*`, Μητρώο, Σήμερα line) | **keep-deepen** | Legal driver from 2027-01-01; documentation duty is the main adoption reason in surveys | R1 §2.1; REPORT C2, C4, C9 | ar-2a/2b done (#731, #733); ev-27 next; özellik |
| Spray form with label gates, PHI/REI locks, «άγνωστο» | **keep-deepen** | Safety core; the trust asset competitors lack | RULES «Do not automate»; evaluation P0s ev-3/4 fixed | ev-14/15 done; ev-36/37 (Bora) |
| Harvest counter, crate label (QR = plain text), destination | **keep-deepen → lot trace** | Art. 18 one step forward needs lot → customer; label already exists | R1 #4; Reg. 178/2002 Art. 18 | ar-4a/4b; özellik |
| Morning cut list (orders − cut → per field → worker card) | **keep-deepen** | Bora's daily pain; the notebook error 166 vs 174 | R1 #1; PROJECT-HISTORY | ar-1a…1c, ar-1d (SQL, Bora) |
| Orders / «Φεύγουν σήμερα/αύριο», Κλούβες import | **keep** | Daily use; feeds the cut list | R1 §3 | dv-10/11 |
| Ταμείο ledger + accountant CSV, veresiye | **keep (owner only)** | Useful, but not the adoption driver; «not official books» line must stay | FINANCE-AND-GROWTH-PLAN §2 | ev-43/49; glossary decisions pending (Bora) |
| Customer statement image | **keep (small)** | Weekly use; must say «Δεν είναι τιμολόγιο» | R1 #5 | ar-5a/5b |
| Backup / restore, storage-persist request | **keep-deepen** | Only copy of real data until LIVE; iOS eviction risk | REPORT F2, B; `db/index.ts` calls `persist()` | R1 #14 backup-age line (not queued) — özellik |
| Σήμερα (home) | **simplify** | «Shows too much and repeats» (Bora 2026-11-27) | DECISIONS 2026-11-27 | dv-6…10, ev-22/23; tasarım |
| Αποθήκη, crop page, year compare, SowRing, CropPace | **simplify** | Duplicated history views; merge into one 12-month strip | R1 §4.5; is-6/7 | dv-17…19, ar-3b; tasarım |
| Crop guide text (`content/crops/el.json`: history, facts, tips, «problems») | **simplify** | Unsourced general text sits next to sourced ranges (`crop-ranges`, each with URL); reads as advice | code read | new; label «γενικό κείμενο, χωρίς πηγή» or drop «problems»; tasarım |
| Sowing timer from own history | **keep (info only)** | Good fit, but after 2027 register and cut list | R1 #3 | ar-3a…3c |
| Rules engine alerts / notifications (`runRules`) | **park** | Not wired to any screen; [SET] values unsigned; 17 bugs found 2026-11-28 | evaluation wiki; RULES rule 3 | ev-28…37; Bora + agronomist |
| Dew/frost observation vs forecast | **park until FROST is signed** | Risks reading as a frost/disease verdict | RULES «Do not automate» | ar-7a/7b |
| Water EC trend, seeds-to-buy, feast-day strip | **park** | Medium value, no deadline | R1 #8–10 | ar-8a/8b, ar-10a, ar-9a |
| Harvest-forecast back-test (WAPE) | **park, never on a screen** | A forecast number invites trust it has not earned | ev-52 text | ev-52 |
| Labour-days note, voice notes, eco-scheme 31.6 | **park** | Personal data / legal research first | R1 #13, #20, #21 | Bora kararı |
| Per-worker speed, ranking, location | **drop (never)** | GDPR worker-monitoring cases; privacy notice promises «Δεν παρακολουθούμε τη θέση σας» | REPORT D7 (primary-excerpt) | — |
| myDATA / ΕΡΓΑΝΗ filing, disease prediction, NDVI, paid tiers pre-pilot | **drop for Phase 1** | Legal acts belong to the accountant; no signed rules | R1 «Not recommended now» | — |

## 2. Compliance gap list for 2027

### 2a. What the register does at `main` (verified in code)
- Machine CSV (RFC 4180, decimal point, ISO 8601 with Athens offset, UTF-8 no BOM) and JSON with the same rows; warnings in a separate file (`export/machine.ts`).
- Annex columns per the team's mapping (`docs/compliance/2023-564-mapping.md`): trade name, authorisation no., start/end, dose as entered + per ha (exact decimals, no rounding), area στρ + ha, ΟΣΔΕ parcel id, crop, EPPO, BBCH, applicator; extras: prescription no., tank-mix id, PHI/REI ends.
- Empty value = empty cell + `missing_*` code; nothing defaulted (safety rule 1). Fill-in list with a target per code (`export/fillin.ts`) and a Σήμερα line (#733).
- Corrections are amending rows (`amends_record_id`); late entries > 7 days (`LATE_AFTER_DAYS = 7`) need a reason and are flagged `late_entry`.
- EPPO codes for 14 crops, each checked on gd.eppo.int; celery, μυρώνι, βλήτα deliberately empty.
- Greek PDF marked «ΠΡΟΣΧΕΔΙΟ … δεν είναι υπογεγραμμένο».

### 2b. Missing or weak
| # | Gap | Why it matters | Smallest change | Queue | Class |
|---|---|---|---|---|---|
| G1 | Real data only on the phone (LIVE off) | ≥3-year retention (Reg. 1107/2009 Art. 67, per COSTS-COMPLIANCE) depends on one device + manual backup | Before 31 Dec: export CSV+JSON+PDF and a backup off the phone; Σήμερα backup-age line | R1 #14 (not queued) | Bora kararı + özellik |
| G2 | Worker «Έγινε» has no start time | `missing_start_time` on every worker spray; counter never reaches 0 | Start-time chips on «Έγινε» | ev-27 (move up) | hata |
| G3 | Three crops without EPPO code | Every spray on them stays incomplete | Agronomist or EPPO lookup by a person; never guessed | none | Bora kararı |
| G4 | Annex «use type» (field / indoor / seed treatment) has no column | COSTS-COMPLIANCE lists it as an Annex field; mapping covers only field use. If Bora sprays in tunnels it is missing [unverified whether he does] | Ask Bora; if yes, a column + SQL | none | Bora kararı |
| G5 | Art. 1(2) alternative location id (no ΟΣΔΕ id, e.g. rented/undeclared plots) not modelled | Pilot farms will hit it | Ask agronomist what Greece accepts [unverified] | mapping «Açık» | Bora kararı |
| G6 | Mapping doc still says 2025/2203 «DOĞRULANMADI», while R1 cites it (EUR-Lex URL, content via excerpt) | Two documents disagree; neither read the full text | One person reads EUR-Lex 2025/2203 and updates both, with date | none | Bora kararı (a reader with EUR-Lex access) |
| G7 | 30-day paper-to-electronic transfer: article number **unverified** (EUR-Lex blocked) | The app's 7-day `late_entry` is stricter, so no code risk; only wording risk | Never quote an article number until read; idea «paper backlog» counter is optional | REPORT C9 | — |
| G8 | Greek national platform/format for the record **unverified** | If ΥΠΑΑΤ sets a format, CSV columns may need mapping | Ask agronomist (COSTS-COMPLIANCE §4 step 5 still open) | none | Bora kararı |
| G9 | Art. 18 one step back (seed/input supplier per lot) and forward (customer per lot) not in one view | Inspection/complaint answer | Lot trace sheet | ar-4a/4b | özellik |
| G10 | Holder VAT id / name come from Πληροφορίες; empty = empty cell, no warning code | Inspector file without holder | Add `missing_holder` warning (read-only) | none | hata |
| G11 | Year boundary: 2026 uses (grace) vs 2027 uses (mandatory) in one file | Inspector wants a clean 2027 file; 2026 records amended in 2027 must stay linked | Export filter by application year (amendments follow their original) | none | özellik |

### 2c. GDPR
- **Does:** no location tracking (geolocation only in owner `ParcelMap`/`parcels/pin.ts`); photos re-encoded to drop EXIF; worker roster = name only; customers/worker cards owner-only, phone-only; RoPA and account-deletion drafts exist; short worker note in Hindi (`worker.data.*`).
- **Gaps:** lawyer bracket visible in `info.privacy.body` (**hata**); full notice not in Hindi (**Bora kararı**); «other data deleted when the working relationship ends» — no code found that does it [unverified; check] (**hata** if absent); transfers outside the EU (Cloudflare, weather) still «to be confirmed by the lawyer» (ropa.md); RoPA, DPA with each pilot farm not written (**Bora kararı**, before pilots).

## 3. Trust design

**Every suggestion or status the app shows must carry five things** (one line visible, the rest on tap; REPORT D9):
1. **What** — one line, a verb in polite plural (glossary rule; ev-19/dt-2).
2. **Why** — the input that triggered it (e.g. «ψεκασμός 24 Νοε, αναμονή 14 ημ.»).
3. **Source** — one of: label signed by «όνομα γεωπόνου · ημερομηνία»; Bora's own records «από N καταγραφές, τελευταία …» (exists: `cx.source.*`); literature with URL (exists: `crop-ranges`); weather «Δεδομένα: model · ώρα έκδοσης», «παλιά δεδομένα» when stale (exists: `wx.source`, `wx.stale`).
4. **Status chip** — «Υπογεγραμμένο» / «Χωρίς υπογραφή γεωπόνου – μόνο πληροφορία» / «άγνωστο».
5. **«Άγνωστο» rules** — unknown never counts as zero or free (exists: `ui.week.unknown`, `ui.sheet.crates.none`); says *what* is missing and offers *one tap to fix* (ev-41 for the «Δείτε γιατί» page).

**Where the app is honest today (keep):** `value.unknown`, harvest blocked on unknown wait, signoff note «Καταγράψτε μόνο υπογραφή που έχετε πράγματι», `notify.rules.unsigned`, `orders.sow.note`, «Χωράφια χωρίς αναμονή» (renamed from «Έτοιμο για κοπή», ev-42), the PDF «ΠΡΟΣΧΕΔΙΟ», disclaimer «μόνο βοήθημα απόφασης». No «ασφαλές/safe», «σίγουρα» or «εγγυ-» claims found in `el.json`/`ui.el.json` except the honest `warn.persist` («δεν εγγυάται»). Percentages are only progress/target and map-area difference, not probabilities.

**Over-claims (fix):**
- T1 `content/crops/el.json`: «facts», «tips», «problems» (e.g. Περονόσπορος) have no source; next to sourced ranges they read as agronomic advice. → mark «γενικό κείμενο» or drop «problems». **tasarım**.
- T2 `ui.sheet.cut.free.why` says the *signed* label shows the wait is over. Verify whether «free» can also come from an unsigned label row or Bora's own entry; if yes, the sentence over-claims. **hata (to verify)**.
- T3 Onboarding headline «Η εφαρμογή προτείνει· εσύ αποφασίζεις» — right message, but informal «εσύ» (dt-2). **tasarım**.
- T4 Any future forecast number (ev-52 WAPE, harvest pace) must say «εκτίμηση» with its error range and source; never a single number. **tasarım** rule.

**Under-claims (fix):**
- U1 «Άγνωστο» fatigue: with many unknown labels, Σήμερα fills with grey «άγνωστο» and nothing says which single action clears most of them. → «N εκκρεμότητες · η πρώτη: ετικέτα του X» line. **tasarım** (fold into dv-8).
- U2 The register counter says «χρειάζονται συμπλήρωση» but not the deadline. → add «έως 31 Δεκ» only if Bora confirms the date wording with the agronomist. **Bora kararı**.

## 4. Measurement plan

**Owner (Bora), monthly, on his iPhone, ~20 min, first run in the week of 7 Dec 2026:**
- **SUS in Greek** (10 items, 1–5). A published Greek SUS exists per REPORT D4 (secondary; the exact validated wording must be sourced before use [unverified]). Benchmarks from the literature: average ~68, good ~71, 85+ excellent (secondary). Record the score, not a verdict.
- **5 timed tasks** (success: alone / with help / failed; seconds; wrong taps). Targets are set by Bora after the first run — none invented here.
  1. Record yesterday's spray with start time, dose and 2 parcels.
  2. Record a harvest of 6 crates from a free planting and print the label.
  3. Find how many crates are missing for tomorrow's orders.
  4. Open Μητρώο, bring one incomplete record to complete, export the machine CSV.
  5. (after ar-4) From a crate label, say which sprays and which customer belong to the lot.
- **Signals from his own data (no analytics, no tracking):** sprays entered > 24 h late (`late_entry` share), Μητρώο incomplete count, days since last backup, records per week. Shown only to Bora, computed on the phone.

**Workers (Hindi), every 2 months, observed by Bora, 10 min:** 3 tasks (mark a job «Έγινε» with start time; record a harvest count; read the re-entry lock). Score only success (alone/with help/failed) and errors; **no SUS** (literacy; Medhi et al. 2011: text forms ~1 error in 20 entries even for trained users — primary, verified). Results on paper or anonymised (W1, W2); **never stored per worker in the app** (§6, C5).

**Pilots:** SUS at week 2 and week 8; time to first complete spray record; share of sprays with no `missing_*`; active-farm count at 30/60/90 days by phone call; exit interview for every farm that stops (reason: unfamiliarity / cost / no fit / bug — the first two were the top reasons in the Purdue 2019 survey cited in R1, secondary). Success line for the pilot is Bora's decision, written before it starts.

## 5. Pilot readiness checklist (before the first neighbour)
- [ ] **Data agreement** (controller = each farm, Aloni operator = processor; DPA per COSTS-COMPLIANCE §2c). EU Code of Conduct on agricultural data sharing as reference (REPORT D8, primary-excerpt). Lawyer review. **Bora kararı**.
- [ ] **Who is the operator?** If Bora runs the service, he must not be able to read a neighbour's prices, customers or sprays (RLS per farm protects app users, not the Supabase account owner). Written rule + who holds admin. **Bora kararı** (see §6 C1).
- [ ] **Exit / «what if Aloni stops»:** each farm can export everything (backup JSON + register CSV/PDF + ledger CSV) from the phone without our server; the PWA keeps working offline; written promise of 90-day notice [number is a proposal]. Supabase Free pauses after 7 days without activity (COSTS-COMPLIANCE, secondary) — decide paid plan before pilots.
- [ ] **Onboarding in person** (REPORT D2; Medhi: human mediator): 1 h at the farm, parcels + 3 products + one spray typed together; Greek one-page guide.
- [ ] **Support:** one phone/WhatsApp number, response promise, a bug-report path that does not need GitHub.
- [ ] **Legal texts:** privacy notice final (no brackets), Greek/Hindi worker notice, disclaimer «δεν αποτελεί συνταγή», account deletion (in-app + web page if stores).
- [ ] **Licences:** Open-Meteo commercial use [price unverified]; map tiles; name/trademark still provisional.
- [ ] **Register works for another farm:** holder fields, ΟΣΔΕ ids, crops outside Bora's 17 (EPPO empty → warning), use type (G4).
- [ ] **Demo separation** checked on a fresh phone (safety rule 4).

## 6. Ten criteria nobody has considered (Aloni-specific)

| # | Criterion | Problem | Evidence | Smallest change | Queue | Class |
|---|---|---|---|---|---|---|
| C1 | **Neighbour data and Bora's conflict of interest** | Pilots are neighbours who sell to the same buyers; if Bora operates the backend he can see their prices/customers | FINANCE plan says money data «never shared»; no operator rule exists | Written separation: pilot data under a separate project/admin, or a third-party operator | — | Bora kararı |
| C2 | **Single-phone legal record** | Until LIVE, the 3-year spray record is one browser store | STATUS «LIVE kapalı»; WebKit eviction (REPORT B, secondary) | Backup-age line + monthly off-phone export ritual | R1 #14 | özellik |
| C3 | **Inspector dry-run** | Nobody outside the team has read the files | no record in repo | Agronomist reads CSV + PDF once; findings → queue | — | Bora kararı |
| C4 | **Counter that can never reach zero** | `missing_start_time` from worker «Έγινε», 3 crops without EPPO → permanent red line breeds «ignore it» | `fillin.ts`, `eppo.ts` | Separate «you can fix» from «needs agronomist» in the counter | ev-27 | tasarım |
| C5 | **Cut targets per worker = performance monitoring** | ar-1b/1c show «hedef 6 · kesilen 2» per worker; over a season this is a productivity record | REPORT D7; notice promises no tracking | No per-worker history/ranking; targets expire end of day; add to RoPA | ar-1b/1c | Bora kararı |
| C6 | **Draft text shipped as final** | Lawyer brackets in the live privacy notice | `info.privacy.body` | Test: no «[» in user-facing strings | — | hata |
| C7 | **«Άγνωστο» budget** | Honest unknowns, but too many on one screen = noise; dv-1 measures height, not unknown count | REPORT F1 «silent-failure budget» | Count unknown chips on Σήμερα in the screen-height ratchet | dv-1 | tasarım |
| C8 | **Year rollover 2026→2027** | Grace-year and mandatory-year records in one export; amendments across years; season boundaries in ROT | REPORT F7; Reg. 2025/2203 (excerpt) | Year filter + test with a 31 Dec 23:30 Athens spray | — | özellik |
| C9 | **Agronomist as the bottleneck** | Every gate (labels, [SET] rules, EPPO gaps, sign-off) waits for one person; no measure of how long | ev-29/30/36/37 waiting | Track «waiting for agronomist: N items, oldest D days» on Bora's list (not in app) | — | Bora kararı |
| C10 | **Continuity of the team** | Development is AI agents on a weekly allowance + Bora; a bug found the week of an inspection may wait | DECISIONS 2026-11-27 (allowance) | Freeze rule: from 15 Dec only register/backup fixes merge; RUNBOOK rollback step tested once | — | Bora kararı |

## 7. Open questions only Bora/agronomist/lawyer can answer
Are real 2026 sprays in the app? · Tunnels/greenhouse use (G4)? · Three missing EPPO codes · Greek national format (G8) · Who operates pilot data (C1) · Lawyer: notice, Hindi version, transfers, retention-on-exit.
