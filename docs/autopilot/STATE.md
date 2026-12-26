# Autopilot state — ARCHIVE since 2026-11-27

> The lock is now the forward-only branch `lock/aloni` (see `docs/autopilot/YONETICI.md` §1); the LOCK line below is no longer used. State lives in `takimlar/aloni-gelistirme/durum.json`.

```
LOCK: none            # format when taken: <run-id> <ISO time UTC> <branch>; a lock older than 90 minutes is stale and may be taken over (note it in REPORT.md)
LAST_RUN: 2026-11-27 03:00 Istanbul, night shift (autopilot/20261127-03-sql-flake-evidence)
LAST_COMPLETED: docs only — no `todo` in QUEUE.md; recorded the new SQL intermittent m18_job_board.sql:90 as item 2b (evidence + hypothesis)
NEXT_SAFE_ACTION: next dev run: still no `todo` item (2/2b monitor, 14 waits for Bora «yükleme tamam», 30 deferred) → stop after Step 2 unless main is red or new failure evidence appears. takimlar/aloni-gelistirme/durum.json (#583) is the interactive session's list, not this queue. Hour-07 run = MORNING VERIFICATION only.
OPEN_BRANCHES: none owned by autopilot
```

## Recovery after a failed or interrupted run
- A run that dies leaves (a) its `autopilot/*` / `night/*` branch and PR on GitHub and (b) possibly a LOCK line. Next run: read LOCK → if older than 90 minutes it is STALE: note it in REPORT.md, take over. Look for an open PR on that branch: if CI is green and QUALITY.md holds → finish it (merge, update QUEUE/STATE); if red → read the FAILURE CONTEXT, fix or write the blocker; never start the same item again from scratch while its PR exists.
- Max 2 attempts per failing step; the failure goes to BLOCKERS.md with evidence and the run switches to the next independent `todo` item.
- Hour-07 (Istanbul) run = MORNING VERIFICATION only: facts → Turkish REPORT.md section → docs-only PR; no development, no merging of other PRs.

## Protocol (every scheduled run)
1. Read `CLAUDE.md`, this file, `QUEUE.md`, `QUALITY.md`, `BLOCKERS.md`.
2. `gh api` (REST only): latest `main` commit + its check runs; open PRs; commits/PR updates in the last 45 minutes by anyone else. If another agent (the interactive Claude Code session, Codex, Dependabot) changed the same files in the last 45 minutes → skip that item, take the next one. If the interactive session is clearly active (commit on main or PR update < 45 min, not authored by autopilot) → **do nothing**, write one line in REPORT.md «interactive session active».
3. Take the lock (edit LOCK in a branch commit `autopilot/<yyyymmdd-hh>-<slug>`; if the lock is held and fresh, stop).
4. Do ONE queue item: red test first, smallest change, `npm ci`, typecheck, **full vitest**, eslint, the relevant Playwright specs (chromium locally: `PW_BROWSER=chromium PW_CHROMIUM_PATH=/opt/pw-browsers/chromium`), before/after screenshots if visual.
5. Push the branch, open/update the PR (REST: `gh api repos/seaevill/Aloni/pulls`), wait for CI (`check`, `sql`, every e2e shard, `static`, Workers Builds). Merge only if QUALITY.md gates pass.
6. Update STATE.md (release lock, LAST_*, NEXT_SAFE_ACTION), REPORT.md (Turkish), QUEUE.md status, BLOCKERS.md if blocked. Commit these in the SAME PR (or a docs-only PR if the item was not merged).
7. End. Never loop: at most 2 attempts at a failing step; then record the blocker with the evidence and switch to the next independent item.
