# Common brief for the four perspective reviewers (read fully before starting)

## The product and the person
«Aloni» (Αλώνι) is an installable PWA (Preact + Dexie/IndexedDB, Supabase backend) for **Bora**. Bora grows leafy greens and herbs on the Megara plain, West Attica, Greece, and sells them by the crate (κλούβα) to regular clients. He has a few workers; some read Hindi. He uses an iPhone outdoors, often early in the morning, in sun, sometimes with gloves and one free hand.
- The UI is Greek first, then Turkish and English.
- The worker screens also have Hindi.
- He also has his own older crate-order app, «Κλούβες» (reference/klouves).

## The owner's new goal (verbatim, 2026-12-01)
«Bundan sonraki temel amacımız daha fazla özellik eklemek değil, çiftçinin daha az zaman ve enerji harcayarak günlük operasyonlarını yönetmesini sağlamaktır.» («From now on our main goal is not to add more features, but to let the farmer run his daily operations with less time and energy.»)

His tasks for the review:
- Treat Σήμερα (Today) as the daily operations hub.
- Make critical safety warnings, order gaps and priority jobs clear at first glance.
- Find repeated information.
- Make the el/tr/en language natural, short and action-oriented.
- Examine the links between order, job assignment, harvest, store and dispatch.
- Find missing links without rebuilding existing features.
- Measure task times and tap counts.
- Evaluate usability before new features.
- For every proposal, state the concrete farmer benefit, the cost, the risks and the success criteria.

What must be kept:
- Keep the current design identity, the safety rules, the data architecture and the permission system.
- Do not loosen tests.
- Do not change spray or harvest safety rules.
- No production access.
- «The goal is not an app that looks technically impressive, but one the farmer misses when he does not use it.»

## Rules for you
- Read /home/user/aloni/ANAYASA.md (article 2: nothing invented; unknown stays «unknown»; every claim needs a source) and /home/user/aloni/CLAUDE.md (safety rules 1–5, "Do not automate").
- Read-only:
  - Never run `git checkout` in /home/user/aloni (it is on another branch).
  - Read main with `git -C /home/user/aloni show origin/main:<path>`.
  - Make no commits and no PRs, do not touch production, and use no Supabase tools.
- **Independence:** you are one of several reviewers. Do NOT read the other reviewers' folders under `$S/pe/` (qa, dev, ux, pm, farmer, agro), only your own and `evidence/`.

## Your evidence (measured on the real app, origin/main bc05bca, Demo farm, Chromium 375×812, clock Fri 20 Nov 2026 12:30 Athens)
`$S/pe/evidence/` with S=/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad. Read these first:
- README.md
- today-inventory.md
- duplicates.md
- scenarios.md (21 runs, taps/typing/scrolls/KLM estimates)
- links.md (order→…→client chain)
- language-samples.md (70 strings el|tr|en)
- bugs.md
- shots/INDEX.md (94 screenshots; open the PNGs you need with the Read tool)

Treat KLM times as estimates, not measured human times. Useful repo docs:
- docs/plan/RULES.md ("Do not automate")
- docs/plan/TECH-SPEC.md
- docs/i18n/VOICE.md
- docs/autopilot/MISSION.md
- docs/research/2026-11-28-product-research.md
- docs/PROJECT-HISTORY.md
- takimlar/aloni-gelistirme/durum.json: the work queue. Items with `durum: "ertelendi"` and the top-level `erteleme_pe1` map are on hold for this review; reference existing item ids instead of re-inventing them.

## Output
Write `$S/pe/<your role>/REPORT.md` in English. If file writing is refused in your environment, put the FULL report in your final message instead. Structure:
1. **Verdict** (≤5 lines): what helps the farmer most today, and what costs him most.
2. **Findings** (≤10). For each:
   - what
   - evidence reference (file + row / shot / scenario id)
   - who it hurts
   - how often (daily / weekly / rare)
3. **Proposals** (≤8, ranked). For each:
   - **benefit:** concrete, with the measured baseline, e.g. «O4: 6 taps → 3»
   - **rough cost:** S/M/L, labelled rough
   - **risks:** safety / permissions / data / offline
   - **success measure:** measurable and privacy-compatible. The app has NO tracking. Use e2e tap/scroll budgets, a timed test session with Bora on his phone, or Bora's own count.
   - **existing queue id(s)**, if any
4. **Must not change**, from your perspective.
5. **Questions only Bora (or his real agronomist) can answer** (≤3).

Keep the report under ~1,800 words. Then return a ≤200-word summary.
