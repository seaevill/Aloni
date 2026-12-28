# Evaluation 2026-11-28

On 2026-11-28 five independent, read-only reviewers evaluated main 682c32d. Full summary, scores and the merged ranked list: [../reviews/team/2026-11-28-evaluation/SUMMARY.md](../reviews/team/2026-11-28-evaluation/SUMMARY.md).

| Dimension | Score (2026-11-28) |
|---|---|
| Usability | 5.5 / 10 |
| Interface | 7 / 10 |
| Decision engine | no score; 17 confirmed bugs (P0 2, P1 4, P2 8, P3 3), latent because `runRules` is not wired into a screen |
| Accuracy | no score; mutation 68.1 %, harvestGuard 0/7, coverage 95.10 % / 91.04 % |
| Data integrity | 5 / 10 |

Most important as of 2026-11-28:

1. A worker can record a harvest from an unsown (planned) planting, and «Σήμερα έγιναν» mislabels a fresh harvest (usability U1, U2).
2. The engine's two P0s (running PHI without a harvest veto; first label row only) must be fixed before `runRules` reaches any screen (engine BUG-1, BUG-2, BUG-3; queue ev-3, ev-4).
3. Switching sync on (`VITE_LIVE`) would break signed labels, corrections and backup restores on day one; fix ev-5 … ev-7 first (data F1–F4).
4. Guards with gaps let defects through: an undefined CSS variable, 1.36:1 contrast, a UX-bar test that never opens a detail screen, harvestGuard with 0 % mutation score (interface ENV-1..4, accuracy 3c).

Where the findings went: queue items ev-1 … ev-54 in `takimlar/aloni-gelistirme/durum.json` (ev-1 … ev-38 and ev-39 … ev-54 arrive in two PRs because of the 450-line gate). Seven of them are `bora-bekliyor` (SQL or agronomist values). Bora delegated every other decision from this evaluation to the team on 2026-11-28 (DECISIONS row of that date).

Evidence in the repo (2026-11-28): the five reports verbatim, 8 screenshots, and the reviewers' probe tests under `docs/reviews/team/2026-11-28-evaluation/` (probes are evidence, not part of any suite).
- (2026-12-07 update) Follow-ups (DECISIONS rows 2026-12-05 unless noted): ev-18 is closed with a rules-core coverage gate only (#1158): thresholds statements 96 / branches 92 / functions 98 / lines 99, measured 96.50 / 92.93 / 98.82 / 99.15 on ae6fda2, and they only go up. Its mutation half is dropped: `work-acc/mutants.mjs` (the 68.1 % above) was never committed; the safety-reducing survivors are covered by ev-14 (#718, harvestGuard), ev-15 (#720) and ev-34 (#769), and only W08 is in no test. ev-21 made the first-load budget a ratchet (#1161); after #1172 the measured first load is 195,983 B (limit +2 % = 199,902 B; absolute cap 209,000 B, which never rises). ev-3 (#673), ev-4 (#675), ev-5 (#677), ev-6 (#684) and ev-7 (#686) are in `durum.json` `biten`; `runRules` is still not referenced in `app/src` at 36d7fbe. ev-55 … ev-62 have their own `kaynak` (pe-2, the second audit, bekçi NITs, Dependabot); ev-17 and ev-53 are `ertelendi` in `erteleme_pe1`.
- (2026-12-28 update) ev-17 and ev-53 are no longer held: both are `tamam`; ev-38 is `calisiyor` and ev-46 `sirada` (`takimlar/aloni-gelistirme/durum.json` at 2ed69a8).
