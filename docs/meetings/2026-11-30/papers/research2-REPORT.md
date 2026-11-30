# Aloni: second-round research (areas A–D), 2026-11-30

Saved by the main session from the research sub-agent's hand-back (it could not write files). R1 = docs/research/2026-11-28-product-research.md. Deep-research run wf_4d431ff4-081 verified only Medhi et al. 2011 (low-literacy UI: text 0%, voice 72%, graphical 100% task completion with help; 56/90 could not navigate menus; ~1 in 20 text-entry errors even for trained literate users; advice: graphical cues, voice, local language, flat navigation, numbers-only input, no scrolling menus, human onboarding).

Evidence levels: primary-full · primary-excerpt · secondary · vendor · unverified. Network blocked webkit.org, developer.mozilla.org, apps.apple.com, eur-lex. Review samples tiny (Area A = anecdote). Aloni code checked read-only at 7db392a.

## A. Complaints about farm apps
- A1 farmOS Field Kit silent sync failure, "spinner forever" (farmos.discourse.group t/515, t/45) — primary-excerpt.
- A2 farmOS: logout deletes unsynced data (t/432); duplicate logs after sync (t/952); files overwritten on sync (field-kit #444) — primary-excerpt.
- A3 Farmable: crashes when adding field/saving (Play review 2026-05-10), 3.78★/293 — secondary.
- A4 Agrivi: price, finance not accounting, poor national tax fit; R1's "no offline" not re-found — primary-excerpt.
- A5 Tend: "defaulted to last year" (season rollover), no offline — primary-excerpt.
- A6 Croptracker: too many features, sluggish on slow net, disliked dial time inputs; wants piece-rate labour — primary-excerpt.
- A7 fieldmargin offline complaint via aggregator — unverified.
- A9 FarmLogs→Bushel, Granular sold: "what happens to my data?" — vendor/secondary.
- A10 Demestichas 2020: five Greek agri apps weak in feedback and error recovery — primary-excerpt.
- A11 Sibanda 2021: bugs second most disliked in plant-disease apps — primary-excerpt.
Implications: red tests for sign-out with pending records, retried ops (no duplicates), photo re-upload (no overwrite); season/year rollover test 31 Dec 2026→1 Jan 2027; time entry by chips not dials; every refusal says what to do next; pilots: "your data leaves with you".

## B. Offline-first PWA failure modes
- B1 best-effort storage evicted under pressure; persistent origins skipped (MDN source) — primary-full.
- B2 persist() granted on heuristics (installed app); **Aloni never calls navigator.storage.persist()** — primary-full.
- B3 Safari 7-day deletion for non-installed sites; installed quota large — primary-full/excerpt.
- B4 WebKit bugs losing IndexedDB/SW (232302, 273827, 277615, 216818) — primary-excerpt. Real protection: off-device backup + sync when online.
- B5 iOS has no Background Sync; sync only while app open — primary-excerpt. Worker screens keep "waiting" until confirmed.
- B6 iOS Web Push only installed + user tap — primary-excerpt/vendor.
- B7 SW update traps; Aloni already uses 'prompt' (T2). Check registration.update() on foreground; show build id.
- B8 device clocks unreliable — secondary. Store device + server time on legal records; show big gaps; never auto-correct.
- B9 client ids avoid insert conflicts (Dexie Cloud) — vendor. Editable records need a conflict rule.
- B10 own test (Node 22/ICU 78) — primary-full: parseFloat("0,6")=0, Number("0,6")=NaN; el-GR "1.234,5"; new Date("2026-11-16") = UTC midnight; 28 Mar 2027 Athens has 23 h. Aloni: 25 inputMode="decimal" fields, comma handled only in some places.
Implications: persist() + show persisted(); backup-age reminder earlier; "not yet sent" until confirmed; foreground update check + build id; one Greek decimal parser (tests "0,6", "1.234,5", "1,5 ", empty), doses first; DST tests for PHI/REI and day counts; no new Date("YYYY-MM-DD") for local dates.

## C. Features used; EU/Greek drivers
- C1 Michels 2020 (n=207): weather/scouting most useful; use < usefulness — primary-excerpt.
- C2 Michels 2026 (n=195): effort expectancy strongest; documentation use 39%→57% — primary-excerpt.
- C3 Melzer 2023 (569 purchases): QA, finance, inventory most bought; traceability rising — primary-excerpt.
- C4 Schulze Schwering 2022 (n=280): documentation duty main reason; barrier: no real-problem fit — primary-excerpt.
- C5 Friedman 2024: build on existing practice — primary-excerpt.
- C6 US vegetable growers 12.3% adoption — secondary. C7 harvest records a known gap (USDA) — primary-excerpt.
- C8 labour: no evidence; keep low.
- C9 Reg. 2023/564 + 2025/2203: 1 Jan 2027 ends optional grace; 30-day transfer of non-electronic records (article number UNVERIFIED) — primary-excerpt. "Paper backlog" counter idea.
- C10 Art. 18 no prescribed lot method. C11 Data Act only with devices.

## D. Evaluation frameworks
- D1 TAM meta-analysis (13,660 farmers): usefulness drives acceptance — primary-excerpt. D2 UTAUT: self-efficacy and onboarding before training — primary-excerpt. D3 conflict on ease: measure both.
- D4 SUS: avg ~68, good ~71, 85+ excellent; Greek SUS exists — secondary. Use for owner/pilots; task success/time for workers.
- D5 WCAG 2.2 targets 24 px AA, 44 px AAA; contrast 4.5:1 — primary-excerpt. D6 outdoor: 7:1 may not suffice in sun; no tint-only states; full-sun test — primary-excerpt.
- D7 GDPR: continuous worker GPS disproportionate (Slovenia 2022), Italy €120,000 fine (2025) — primary-excerpt. No background worker location.
- D8 EU Code of Conduct agri data — pilot data agreement. D9 trust: one-line "why" + who signed, details on tap. D10 Rose 2016/2018: 15-factor DST checklist.

## F. Criteria not yet considered
1 silent-failure budget; 2 persistent-storage health; 3 iOS sync only while open; 4 build id + foreground update; 5 clock skew; 6 decimal comma + DST-safe PHI/REI; 7 season/year rollover; 8 30-day paper backlog; 9 Greek SUS + task measures; 10 outdoor legibility; 11 GDPR worker monitoring; 12 pilot data agreement / vendor exit; 13 sized explanations + validation status; 14 Data Act only with devices; 15 training/local help as product.

## G. Gaps
No farm-app review-mining study; no leafy-greens feature ranking; EUR-Lex unreachable (30-day article unverified).
