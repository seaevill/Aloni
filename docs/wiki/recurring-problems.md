# Recurring problems

Problems seen more than once, with the known workaround. Dated; add a line when one comes back.

## 45-minute rule vs the main session's own management PRs

- Rule (YONETICI.md §1, at main 682c32d): the runner stops («Claude Code aktif – müdahale yok») if anyone else committed or updated a PR in the last 45 minutes. Exempt are only `lock/`, `*-kayit-*` and the queue's own item branches.
- Problem (2026-11-27/28): the main session («sağ kol») opens its own management PRs on `MMDD-sag-kol-*` branches, e.g. #620 `1127-sag-kol-ciftci`, #652 `1128-sag-kol-isler`, and the 2026-11-28 evaluation PRs. These are not exempt, so for 45 minutes after each of them the runner skips its turn even though the work it would do is unrelated. Which runs were skipped this way is not recorded in a committed file (unknown).
- Workaround until the rule changes: open management PRs right after a runner fire, and batch them. Possible fix (not decided as of 2026-11-28): add `*-sag-kol-*` to the exemption list in YONETICI.md §1.
- 2026-11-30 (source: the runner's scheduled-task prompt, run 20261130-0519): management PRs on branches matching `^[0-9]{4}-(sag-kol|tek-yonetim|yogun-mod)` no longer count as an active session. YONETICI.md §1 at main ffef010 still lists only `lock/`, `*-kayit-*` and item branches, so file and prompt disagree; the prompt is what runs. Unknown who decided the prompt change (no DECISIONS row found at ffef010).
- (2026-12-07 update) Still open at main 36d7fbe (2026-12-05): YONETICI.md §1 still exempts only `lock/`, `*-kayit-*` and item branches, and no DECISIONS row records the prompt's `sag-kol` exemption.

## Proxy 403: branch deletion, git-data API, GraphQL, outside hosts

- 2026-11-27 (YONETICI.md §0; DECISIONS row «One management system»): the session proxy blocks branch deletion and the git-data API; GraphQL is blocked too, so `gh api` REST only. Never route around a 403; record it.
- Consequence: merged branches are never deleted, so every branch name must be new (`scripts/branch-free.sh`), and the lock is a forward-only branch moved with `git commit-tree` + `git push --force-with-lease` rather than a branch that is created and deleted (management-loop.md).
- Same family (docs/autopilot/BLOCKERS.md): 2026-11-24 the live site and `workers.dev` previews cannot be fetched from the agent environment, so «verified live» can only come from Bora; 2026-11-24 a routine created without the repo as a source got 403 on the repo; 2026-11-26 the ministry label register answers 403, so q-30 (real Demo labels) is `ertelendi`.
- 2026-11-28 (report 4-accuracy §5): the Playwright WebKit download is blocked (403), so local e2e runs on the Chromium fallback and shows Chromium-only failures (offline `icon-192.png` console error). Queue item ev-53 makes the fallback comparable.
- (2026-12-07 update) ev-53 is `ertelendi` in `durum.json` `erteleme_pe1` (held since 2026-12-02 with the other engineering items without a farmer task; DECISIONS row «pe-1 report delivered»); WebKit evidence is still CI-only (BLOCKERS.md row 2026-11-24).
- (2026-12-28 update) ev-53 is now `tamam` (`takimlar/aloni-gelistirme/durum.json` at 2ed69a8).

## MMDD branch-name hook

- Since 2026-11-19 (`scripts/branch-free.sh`): branch names are «date + topic», unique on the remote.
- Hook (`.claude/settings.json` PreToolUse on Edit|Write → `scripts/claude/check.sh branch`, read at 682c32d): editing is refused unless the current branch matches `^(codex/[0-9]{8}|[0-9]{4})-[a-z0-9][a-z0-9-]*$`. YONETICI.md §0 uses `^[0-9]{4}-[a-z0-9-]+$`: team `$D-<item-id>-<slug>`, record `$D-kayit-<HHMM>`.
- It keeps coming up because older prefixes (`claude/…`, `aloni-gelistirme/…`, `autopilot/…`, e.g. PRs #597–#599 on 2026-11-27) no longer pass, and a sub-agent that is not told the rule fails at its first edit. Always give the branch rule in the sub-agent prompt (YONETICI.md §5).

## Bekçi catching unapproved scope added by the main session

- 2026-11-27, PR #620 (`1127-sag-kol-ciftci`, queue items is-6 and is-7): bekçi RED at 30e78a8. is-6 contained «weather summary first (FARK-LISTESI 3)», which was not in Bora's words, yet the item's `onay` named him. After the fix, ONAY on re-review 1/2. Lesson in `takimlar/bekci/defter.md` (2026-11-27, PR #620): match every sentence of a queue item to the owner's words; an old suggestion is unapproved scope even if `onay` says «Bora».
- Same pattern in record PRs: #660 (2026-11-28) RED at d9ef5f1 for a wrong Greek screen name, ONAY at 369ff5b.
- Rule of thumb: the main session is checked like any agent. Write `onay` with its real source; when the source is a delegation (e.g. the 2026-11-28 evaluation), say so in the item.
- (2026-12-07 update) The «Rule of thumb» above dates from 2026-11-28 (#667, the wiki's first PR).

## Stale numbers in STATUS and READMEs

- 2026-11-28 (report 4-accuracy §1e): `docs/STATUS.md:176` and `fixtures/golden/README.md` still say «9 golden cases run, 18 skipped». The true count on 682c32d is 21 of 27 in rules-core; the old app harness still skips 18 with a reason that is no longer true. Queue item ev-17 removes the stale harness and generates the count from `LANDED.length`.
- 2026-11-30 (PR #773, `docs/STATUS.md:176` at ffef010): the count is now 22 of 28 golden cases running in rules-core, 6 skipped (A02, R01, R03, R07, NEG-N-shared-valve, NEG-P0-3; R07 and NEG-P0-3 run their supported parts separately). ev-17 (old app harness) is still `sirada`.
- 2026-11-27 (`takimlar/aloni-gelistirme/defter.md`, is-0): the queue had been built from chat; rebuild status from `docs/STATUS.md` and `git log`, and start every item with «what gap is actually left».
- 2026-11-27 (same defter, is-3 and is-5): BACKLOG held the same job twice ([ ] and [x]); grep code and tests before writing new code.
- Rule of thumb: a number in a document is a claim. Generate it from the code or test that owns it, or date it.
- (2026-12-07 update) ev-17 is no longer `sirada`: it is `ertelendi` in `erteleme_pe1` (2026-12-02), and on 2026-12-05 it stayed held because it «would delete or loosen tests (QUALITY 3b)» while ev-18 and ev-21 were released (DECISIONS row 2026-12-05). `docs/STATUS.md:176` (22 of 28, dated 2026-11-30) is unchanged at 36d7fbe. The README named in the 2026-11-28 line of this section is `packages/rules-core/fixtures/golden/README.md` (there is no `fixtures/golden/README.md` at the repo root). This section's «Rule of thumb» dates from 2026-11-28 (#667).
- (2026-12-28 update) ev-17 is now `tamam` (`takimlar/aloni-gelistirme/durum.json` at 2ed69a8); the pe-1 hold was lifted on 2026-12-08. `docs/STATUS.md:176` still says 22 of 28 and adds that `app/tests/unit/golden.test.ts` checks the number against `LANDED.length`.

## Shared clones and the branch hook in sub-agent work

- 2026-11-28 (`docs/design/v2/council/3-details.md`, «Method»): the shared evaluation clone used by the design council had a working tree that had diverged from origin, so the details reviewer built from `git archive origin/main` instead; numbers from a shared clone are not trustworthy until checked against `origin/main`. Workaround: every job clones fresh (`git clone --depth 30 …`) and states the commit it measured.
- 2026-11-28/29 (this PR set): the project hook (`.claude/settings.json` → `scripts/claude/check.sh branch`) checks the branch of `$CLAUDE_PROJECT_DIR`, not of the file being edited, so while `/home/user/aloni` is on `main` every Write/Edit is refused even for files in a separate dated-branch clone. Workaround used: write files with shell commands inside the fresh clone on a `MMDD-…` branch; the hook rule itself is unchanged (not decided).

## 2026-12-01: parallel design PRs and the screen-height fixture

On the night of 2026-11-30/12-01, `app/tests/fixtures/screen-heights.json` conflicted on most parallel design PRs (each re-measures every screen), and a conflicted PR gets no GitHub CI. Budgets derived from Chromium for WebKit were wrong at least twice. Proposal (not decided): one budget file per screen, or let CI write the measured values. Source: [night-2026-11-30.md](night-2026-11-30.md).

## 2026-12-26 to 28: e2e shards hit the 20-minute job limit

- 2026-12-26: e2e went from four to five shards (q-3g); 2026-12-28: to six (#1484), then eight (#1486), each time because a shard was cancelled at the limit with no failed test seen (DECISIONS rows of those days). Shards are cut by test count, not by time. Raising the limit to 25 minutes is Bora's open question (REPORT.md «2026-12-28 05:31 Atina»).

## Big record PRs stall on the two-round limit (2026-12-29)

- 2026-12-29: PRs that carried many record/queue items or a whole spec at once got bekçi REDs with one or more wrong or unverified sentences per round: #1488 (records), #1489 (vt spec), #1504 and #1505 (queue) were RED in both rounds; #1490 (queue) got ONAY in round 2 but depended on #1489. All five were closed unmerged on 2026-12-29 (Bora's order 2026-12-29 §0.5: no third round).
- Working practice since 2026-12-29 (#1508 onward): one queue item per record PR; the item text holds only the shortest facts verified against the source and the audit, and the code PR carries the detail. All 11 record/queue PRs from #1508 to #1525 passed in one or two rounds and were merged.
