# Evidence pack: Aloni usability review

Facts measured on the real built app. No recommendations. A value that could not be measured is written «unknown» with the reason.

## What was measured

| Item | Value |
|---|---|
| Code | `origin/main` at **bc05bcaa44dccec1b5190a7b4f5daf52cb55d1db** (2026-12-01 18:45:24 +0000, «hata-47: field rows and a job's planting rows are real buttons that open something (#912)»), in a detached worktree `$S/pe/wt-evidence` (S = /tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad). `git status` in the worktree is clean: no file of the app or its tests was changed. |
| Build | `npm ci` at the repo root (as the CI «static» job), then `npm run build` (root → app: `tsc --noEmit && vite build`), the same command Cloudflare Workers Builds runs (wrangler.jsonc). Live features OFF (no `VITE_LIVE`), as in the CI «app» project. `VITE_DS_GALLERY` not set. The bundle carries the build id `bc05bca` (dist/assets/index-BuWyxewn.js). |
| Serving | `npx vite preview --port 4821 --strictPort --host 127.0.0.1` from `app/` (static serving of `app/dist`). **Port 4821, not 4811**: see «Could not be done». Served = built: sha256 over HTTP equals sha256 on disk for `index.html` (adcf6d26…f5dc) and `assets/index-BuWyxewn.js` (674e6f80…7fdb); checked at start and again after a restart of the server. Server stopped at the end. |
| Browser | Google Chrome for Testing 158.0.8127.36 (`/usr/bin/google-chrome`), headless, driven by the project's Playwright 1.65.1 (`wt-evidence/node_modules/playwright`). Tracing off. |
| Viewport | 375×812, `hasTouch: true`, locale `el-GR`, timezone `Europe/Athens`, localStorage `onboarding_seen=1` (the same «seen» state as app/playwright.config.ts). deviceScaleFactor **2** for the Σήμερα shots and the form first views, **1** for everything else (scenarios, sheets, tabs, worker). |
| Clock | `page.clock.setFixedTime` (as app/tests/e2e/helpers/clock.ts `fixClock`): **2026-11-20T10:30:00Z = Fri 20 Nov 2026, 12:30 Athens** (the e2e `TEST_NOW`). Repeats at **2026-11-20T05:00:00Z (07:00 Athens)** and **2026-11-20T16:00:00Z (18:00 Athens)** for Σήμερα; scenario O8 runs at 07:00. Real date of the run: 2026-12-01. |
| Data | Demo farm only: the **season Demo** (Άλλα → «Ρυθμίσεις και σύνδεση» → «Φόρτωση επίδειξης σεζόν», `data-testid=demo-season-load`, as in demo-season-today.spec.ts), loaded fresh in every browser context with the clock already set, so its dates are relative to Fri 20 Nov. It has 7 parcels, 12 plantings, 3 workers (Νίκος, Θεόδωρος, Ελένη), 6 clients (Πελάτης Α–ΣΤ), orders, harvests, sprays and jobs, all fictional. The classic Demo (`loadDemoAndSettle`) was not used for measurements. |
| Worker | The Demo worker view (Άλλα → «Προβολή εργάτη (επίδειξη)», worker Νίκος), el and hi. A signed-in worker phone exists only in the e2e build with a mock backend and was not used. |

## Files

| File | Content |
|---|---|
| shots/ + shots/INDEX.md | 93 screenshots (file → state) |
| today-inventory.md / today-inventory.json | Σήμερα top to bottom at 12:30 (46 rows, y, h, text, tappable, what it opens, class, first-812 mark), the two folds, and the 07:00 / 18:00 differences. JSON holds all three runs. |
| duplicates.md | Facts shown more than once on Σήμερα (D1–D12), the same facts on other screens (E1–E10), lists shown in the same form on Σήμερα and another tab |
| scenarios.md / scenarios.json | O1–O11 and W1–W3 (21 executed runs incl. route variants), with taps, characters, choices, scrolls, screens, completion, blockers, wall time and a KLM estimate; quoted screen text per run. Raw per-run JSON in scenarios-raw/. |
| links.md | 21 order/job/harvest/store/dispatch/client pairs: exists / partial / missing |
| language-samples.md | 70 strings el / tr / en with flags; language-raw.json holds the 77 strings collected |
| bugs.md | Repro steps for what broke (B1–B6), two-screen contradictions (B7–B10), setup artefacts |
| overflow-raw.json, links-probe.json, shots-index.json, shots-errors-*.json | Raw outputs of the scripts |

## Scripts (in $S/pe/scripts/, run with `node <script>` while the server runs; port via `PE_PORT`, default 4821)

| Script | Does |
|---|---|
| lib.cjs | Shared: launch Chrome, context, clock, tab/settings helpers (mirrors app/tests/e2e/helpers/tabs.ts, demo.ts, clock.ts), season Demo load |
| run.cjs | The counting runner used by the scenarios (taps, characters, choices, scrolls, screens, KLM) |
| today-inventory.cjs | `node today-inventory.cjs noon probe`, `… morning`, `… evening` |
| shots.cjs | Tabs, sheets one tap from Σήμερα, forms, tr/en Σήμερα, worker el/hi |
| scenarios.cjs | `node scenarios.cjs [ID …]` (all when no ID) |
| links-probe.cjs, links-check2.cjs | Link walk (links.md) |
| lang.cjs | Strings in el/tr/en |
| overflow.cjs | Text overflow and horizontal scroll scan |
| diag-*.cjs | Diagnostics behind bugs.md (save position, worker done, REI vs harvest, bell, register) |
| write-inventory.cjs, write-scenarios.cjs, write-language.cjs | Turn the raw JSON into the .md files |
| explore*.cjs | First look at the screens (text dumps), kept for traceability |

Commands used, in order:

```
git -C /home/user/aloni fetch -q origin main
git -C /home/user/aloni worktree add --detach $S/pe/wt-evidence origin/main
cd $S/pe/wt-evidence && npm ci && npm run build
cd app && npx vite preview --port 4821 --strictPort --host 127.0.0.1      # 4811 was taken
curl + sha256sum on index.html and the main bundle (served vs disk)
cd $S/pe/scripts && node today-inventory.cjs noon probe && node today-inventory.cjs morning && node today-inventory.cjs evening
node shots.cjs && node scenarios.cjs && node links-probe.cjs && node links-check2.cjs && node lang.cjs && node overflow.cjs && node diag-*.cjs
node write-inventory.cjs && node write-scenarios.cjs && node write-language.cjs
```

## Could not be done, or done differently

- **Port 4811**: held for the whole session by another process (`vite preview --outDir …/scratchpad/dist41 --port 4811 --strictPort`, started from another agent's worktree `.claude/worktrees/agent-ac5adfa606a98ea6d`). It served a different build (its index.html hash differs). It was not stopped because it is not this task's process. Port 4821 was used with `--strictPort`. The server was restarted once (a background time limit stopped it) and the served files were checked again.
- **WebKit** (the CI browser) was not used: Chromium as instructed. Layout and native pickers may differ on an iPhone.
- **Native date/time pickers**: Chrome draws them in US format; in the scenarios a picker counts as 2 taps + 1 choice and the wheel is not modelled. Only W1 used one (the spraying start time); O6 used the app's own quick chip «πριν από 1 ώρα».
- **O5** (a weeding job assigned to a worker): no job kind other than spraying exists in the UI; measured the attempt (O5), the nearest substitute, a free-text note for tomorrow (O5-note), and a spray job for tomorrow, stopped at the dose (O5-spray).
- **O6**: filled up to the save button, save not pressed. The dose came from the app's «Ίδια με την ετικέτα» button (a copy of the stored Demo label value; nothing typed); the lot quantity was set to «Δεν ξέρω». For an unsigned label (O6-unsigned) and a blocked label (O6-incomplete) the run stopped before the dose. No label value was typed anywhere.
- **O8 at 12:30**: today's loads cannot be marked after 12:00 (the board and its crop sheets switch to tomorrow); the marking run (O8) used 07:00.
- **O2 at 07:00** was not run; the 07:00 Σήμερα line reads «Για σήμερα λείπουν 48 κλούβες …» (today-inventory.md).
- **links L5**: whether rows of «Συγκομιδές στα ίδια φυτά από τότε» open a harvest is unknown: no measured job had harvests after its date.
- **Human time** was not measured. Wall times are automation times with fixed settle waits; the KLM numbers are estimates from the given constants.
- **Hindi** strings: the worker screen was captured in hi (shots/worker-*-hi-*.png); hi is not part of language-samples.md (el/tr/en only, as asked).
- Production, Supabase and any account: not touched. No commit, push or PR. No rule or threshold changed.
- The worktree `$S/pe/wt-evidence` is left in place (detached, clean) so the scripts can be re-run; remove with `git -C /home/user/aloni worktree remove $S/pe/wt-evidence`.
