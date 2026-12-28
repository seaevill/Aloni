# Management loop

Source of truth: `docs/autopilot/YONETICI.md`, read at main 682c32d (2026-11-28); the file was last changed in commit 5416726 (#603, 2026-11-27). `ANAYASA.md` and `CLAUDE.md` win over it.

## How it came to be (dated)

- 2026-11-27, PR #600 (branch `1127-tek-yonetim`, merged 2026-11-27 04:59 UTC as 9c76c59): «One management system». One work queue (`takimlar/aloni-gelistirme/durum.json`; `docs/autopilot/QUEUE.md` and `STATE.md` became archives), one scheduled runner «Aloni yönetici» following YONETICI.md, merge only with all CI gates green AND a bekçi ONAY comment carrying the head SHA. DECISIONS row 2026-11-27 «One management system» records Bora's five «evet» answers.
- 2026-11-27, PR #603 (branch `1127-yogun-mod`, merged 08:18 UTC as 5416726): intensive mode. The runner fires hourly and the daily code-job cap is 12 up to and including 2026-12-01 (Athens), then back to 4 and every 3 hours (`durum.json` field `yogun_mod`; DECISIONS row 2026-11-27 «Intensive mode»).

## One runner, one lock (YONETICI.md §1, at 682c32d)

- Lock = the tip commit of the forward-only branch `lock/aloni`: message `LOCK run=<RUN> at=<ISO>` (held) or `FREE …`. Taken with `git commit-tree` + `git push --force-with-lease` (compare-and-swap); «[rejected] (stale info)» means another runner won, so stop.
- A LOCK younger than 150 minutes means «başka koşu sürüyor»: stop. An older one is taken over and the report says so.
- The lock is released at the end, also after a failure.
- The runner also stops (and releases) if someone else committed or updated a PR in the last 45 minutes, except on `lock/`, `*-kayit-*` and the queue's own item branches. See recurring-problems.md for how this collides with the main session's own management PRs.

## One decision per run (YONETICI.md §4, at 682c32d)

First match wins: (1) main red → maintenance from the failing log; (2) `simdi` has an open PR → continue it (team fix, bekçi, or merge); (3) the first `sirada` item with `onay`, `durum: sirada`, `deneme` < 2, under the daily cap → take it; (4) `tur: bakim` items only with new failure evidence; (5) nothing → report only. An item without `onay` is never taken. Two failures make an item `engelli`.

Chaining: there is no loop inside a run. A run does one item, then ends with its record PR; the next fire (hourly until 2026-12-01) takes the next item. Example 2026-11-28: is-8 (#653), is-9 (#655), is-10 (#657), is-11 (#659) merged in four consecutive runs, each followed by a record PR (#654/#656/#658/#660; see `docs/autopilot/REPORT.md` headers of 2026-11-28).

- 2026-11-30 (superseding the paragraph above; source: `takimlar/aloni-gelistirme/durum.json` `son_kosu` «yönetici koşusu 20261130-0457 (zincir)» and the REPORT.md section «2026-11-30 07:08 Atina», read at main ffef010): runs now chain. As its last step a run that leaves approved work and is under the daily cap fires the next run at once («zincir»), at most once per run, valid up to and including 2026-12-01 (Athens). This rule lives in the runner's scheduled-task prompt, not in `docs/autopilot/YONETICI.md` (not there at ffef010).
- 2026-11-28/29 (YONETICI.md §4, read at ffef010): §4 also has a Monday weekly audit (first run at or after 07:00 Athens, instead of a code job), a daily design review (first run at or after 09:00), the preview flow for `gosterim: true` items (merge only with Bora's `gorsel_onay`), and the 19:00 evening list. Details: [design-v2.md](design-v2.md); approvals: [owner-preferences.md](owner-preferences.md).
- (2026-12-07 update) The intensive mode (hourly fire, cap 12), the «zincir» chaining and the «Quota night» (no cap until 2026-12-01 05:00 Athens) were all dated up to 2026-12-01 and have ended. Read at main 36d7fbe (2026-12-05): YONETICI.md says the runner fires every 3 hours and §4 step 3 caps code jobs at 4 a day; CLAUDE.md «Şirket düzeni» says «3 saatte bir»; `durum.json` `yogun_mod` says «sonra 4'e ve 3 saate döner». No committed file says whether the scheduled-task prompt still carries the chain rule (unknown).
- (2026-12-07 update) Read at main 36d7fbe, §4 also holds «Freeze» (Bora 2026-11-30, BORA.md decision 5 ★; DECISIONS row «Bora's answer to the meeting decision list»): from 2026-12-15 00:00 up to and including 2027-01-05 (Athens) only spray-register, backup and bug-fix work merges; other items are skipped and their open PRs (previews with `gorsel_onay` included) stay unmerged until 2027-01-06; record PRs are not affected; the end date is the team's proposal. It also holds «SQL items» (same row, decisions 15, 21, 23): `[SQL` items are written and reviewed but never applied or merged by the runner, one SQL PR open at a time.
- (2026-12-28 update) The «Freeze» in the line above is cancelled (Bora 2026-12-13; YONETICI.md «Freeze cancelled» and DECISIONS 2026-12-13, read at 2ed69a8): the runner skips no item because of it. The «SQL items» rule stays.
- (2026-12-28 update) `docs/autopilot/REPORT.md` has no runner section between «2026-12-13 17:05» and «2026-12-27 22:05» (runner dormant; the main session did the work, see the «Sağ kol» rows in DECISIONS for those days). Runner sections resume on 2026-12-27.
- (2026-12-07 update) The first weekly audit (2026-11-30, REPORT.md «2026-11-30 07:21 Atina — yönetici koşusu 20261130-0519 (haftalık denetim)») proposed team rules A1–A5 and bekçi rules B1–B7; PR #779 that adds them is still open and unmerged (GitHub, read 2026-12-07), so they are NOT in force: `takimlar/aloni-gelistirme/kurallar.md` and `takimlar/bekci/kurallar.md` at 36d7fbe still end at item 10. Rule files are read-only for agents (ANAYASA article 4); Bora merges #779.

## Team and bekçi (YONETICI.md §5–§7)

- The team (`aloni-gelistirme`) and bekçi run as general-purpose sub-agents with the body of `.claude/agents/<name>.md` as identity.
- Bekçi's decision block is posted verbatim as a PR comment starting with `**Bekçi kararı**` and containing `SHA: <head>`. That comment is the only valid ONAY; any new commit invalidates it.
- Merge (squash, pinned to the head SHA) only when that SHA has every check-run (check, sql, static, e2e 1–3, pr-size, Workers Builds) green or skipped, no `supabase/**` file is touched, and QUALITY.md holds.
- (2026-12-07 update) Re-read at main 36d7fbe (2026-12-05): §5–§6 are unchanged since 682c32d; §7 now also requires `gorsel_onay` in durum.json for a `gosterim: true` item and, inside the Freeze window, only register, backup and bug-fix items. Bekçi's running tally is `denetim_sayaci` in `takimlar/bekci/durum.json`: 315 ONAY / 36 RED at 36d7fbe (#1173, 2026-12-05).
- (2026-12-28 update) The «e2e 1–3» in the gate list above is overtaken: CI runs the e2e tests in eight shards since #1486 (2026-12-28; `.github/workflows/ci.yml` at 2ed69a8), and every shard must be green. Since 2026-12-13 code PRs also get a Codex review, and the main session's merge script refuses a PR with unresolved Codex findings (DECISIONS 2026-12-13). Bekçi's tally at 2ed69a8: 580 ONAY / 92 RED. PR #779 (audit rules) is still open (GitHub, read 2026-12-28).

## Record PRs (YONETICI.md §8)

Every run, also an empty one, ends with a docs-only PR from `MMDD-kayit-HHMM` that changes only `docs/autopilot/REPORT.md`, `takimlar/*/durum.json` and `takimlar/*/defter.md`, goes through bekçi like any PR and is merged under §7. The report is plain Turkish in five numbered parts. Example: #660 (2026-11-28) got a bekçi RED at d9ef5f1 because the report called the screen «Μητρώο» instead of the on-screen «Αρχείο ψεκασμών», then ONAY at 369ff5b, merged as 682c32d.
- (2026-12-07 update) YONETICI.md §8 at 36d7fbe also allows `docs/wiki/**` in the weekly audit run's record PR (not in the 682c32d text quoted above).

## Hard stops (YONETICI.md, «Hard stops», at 682c32d)

Production deploy or Cloudflare/Supabase writes, applying SQL, paid services, messages to customers/workers/outsiders, merging `supabase/**`, changing `ANAYASA.md`/`sirket/`/any `kurallar.md`, dose/label/PHI values, a PR over 450 changed lines. The runner's trigger has no connectors on purpose.
