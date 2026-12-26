# Aloni yönetici — the one scheduled runner (Bora approved 2026-11-27)

One cloud scheduled task («Aloni yönetici») fires every 3 hours in a fresh session and follows THIS file. It replaces the hourly night autopilot (that trigger is disabled, not deleted, once this runner has a proven automatic run). It runs the company flow (`/kos`): team → bekçi → gates → merge → record → Turkish report. `ANAYASA.md` and `CLAUDE.md` win over this file.

Single work queue: `takimlar/aloni-gelistirme/durum.json`. `docs/autopilot/QUEUE.md` is an archive. Gates: `docs/autopilot/QUALITY.md`. Mission and screen priorities: `docs/autopilot/MISSION.md`. Blockers: `docs/autopilot/BLOCKERS.md`. Owner report: `docs/autopilot/REPORT.md`.

## 0. Setup
```
git clone --depth 50 https://github.com/seaevill/Aloni && cd Aloni
git config push.negotiate false
RUN=$(date -u +%Y%m%d-%H%M); D=$(TZ=Europe/Athens date +%m%d)
```
Use `gh api` REST only (GraphQL is blocked). Branch deletion and the git-data API are blocked by the proxy: never route around a 403, record it. Branch names must match the repo hook `^[0-9]{4}-[a-z0-9-]+$` (MMDD-topic): team `$D-<item-id>-<slug>`, record `$D-kayit-<HHMM>`.
**Dry run:** if the fire text starts with `KURU KOŞU`, do steps 1–4 plus the lock proof (a second take with the old view must be rejected), write NOTHING except lock commits, and answer with what you would do.

## 1. Lock (one runner at a time; forward-only branch `lock/aloni`)
The tip commit message is `LOCK run=<RUN> at=<ISO UTC>` (held) or `FREE run=<RUN> at=<ISO UTC>`.
```
git fetch origin refs/heads/lock/aloni:refs/remotes/origin/lock/aloni
S=$(git rev-parse origin/lock/aloni); MSG=$(git log -1 --format=%s $S); T=$(git rev-parse $S^{tree})
# MSG starts with LOCK and is younger than 150 minutes -> reply «başka koşu sürüyor» and STOP
L=$(git commit-tree $T -p $S -m "LOCK run=$RUN at=$(date -u +%FT%TZ) [skip ci]")
git push --porcelain --force-with-lease=refs/heads/lock/aloni:$S origin $L:refs/heads/lock/aloni
# «[rejected] (stale info)» = another runner took it first -> STOP
```
Release at the very end (also after a failure): `F=$(git commit-tree $T -p $L -m "FREE run=$RUN at=… [skip ci]")`, push with `--force-with-lease=refs/heads/lock/aloni:$L`. A stale lock (>150 min) is taken over the same way; say so in the report.
Also stop («Claude Code aktif – müdahale yok», release the lock) if a commit or PR update by someone else (branch not `lock/`, `*-kayit-*`, or an item branch of this queue) happened in the last 45 minutes.

## 2. Read (in this order)
`ANAYASA.md`, `sirket/AJAN-KIMLIGI.md`, `CLAUDE.md`, `takimlar/aloni-gelistirme/{takim.md,kurallar.md,durum.json,defter.md}`, `takimlar/bekci/{takim.md,kurallar.md}`, `docs/autopilot/{QUALITY.md,MISSION.md,BLOCKERS.md}`, the top section of `docs/autopilot/REPORT.md`.

## 3. Facts (never guessed)
Latest main commit and the CONCLUSION of each check-run; open PRs; for `durum.json` `simdi`: its PR state, head SHA, check-runs and comments.

## 4. Decide ONE thing (first match wins)
1. **Main is red** → maintenance: root cause from the failing log («FAILURE CONTEXT»); a green rerun is not a fix. Counts as a code job (`kod_isi` + 1).
2. **`simdi` has an open PR** → continue it, never start a new item: CI red → team fixes; no bekçi verdict at the head SHA → bekçi; ONAY at head SHA + gates green → merge (step 7). PR merged → item `tamam`.
3. **First `sirada` item with `onay` set, `durum` = `sirada`, `deneme` < 2**, and `gunluk.kod_isi` < the daily cap for today (Europe/Athens date; cap 4, but 12 up to and including 2026-12-01 — Bora's intensive mode, see `durum.json` `yogun_mod`; night shift: a job started before 2026-11-29 08:00 Athens may use a cap of 24 — Bora asked for work «until 08:00», the number 24 is the main session's choice; from 08:00 on 2026-11-29 the cap is 12 again, counting that day's jobs) → take it: move it to `simdi`, `deneme` + 1, `kod_isi` + 1.
4. **Maintenance with new evidence only** (`tur: bakim` items, e.g. a monitored test failed on main in the last 24 h).
5. Nothing → no agents; short report (step 8) and stop.

**Weekly audit (Bora approved 2026-11-28):** on Mondays, the first run at or after 07:00 Athens does the audit INSTEAD of a code job: (a) `.claude/commands/denetim.md` steps 1–3 — the rule-candidate table goes into the REPORT.md section and `bekleyen_kararlar`; no `kurallar.md` or `defter.md` change until Bora answers (steps 4–6 need his explicit word); (b) lint `docs/wiki/`: contradictions, orphan pages, missing links in `index.md`, undated or overtaken claims (add a dated superseding line, never rewrite history). Wiki fixes go in that run's record PR.
**Design review (Bora approved 2026-11-29: «Onaylıyorum»):** every day, the first run at or after 09:00 Athens does a design review INSTEAD of a new code job, but §4 steps 1–2 (main red; `simdi` with an open PR) still come first, and on Mondays the weekly audit takes the first run at or after 07:00 and the design review the next run. (a) Take 375 px screenshots (full-season Demo) of every screen changed by PRs merged to main in the last 24 h and of every open «[Önizleme]» PR; (b) compare them with `docs/design/v2/PLAN.md` (tokens, content order, height budgets, tap counts) and with the PRs' before/after images in `docs/design/v2/shots/`; (c) write a short «tasarım tutanağı» (plain Turkish, at most 8 lines: what matches the plan, what drifts, which queued item fixes it) in that run's REPORT.md section; (d) in its record PR it may change ONLY the order of `dv-*`/`dt-*` items in `sirada` — no new item, no text change, no other item moved, and never against the dependencies listed in PLAN.md §8 (e.g. dv-1 first, dv-6 → dv-10 in order, dv-11 before dv-17, ev-26 → dv-22 → dt-10); new scope goes to `bekleyen_kararlar`. The record PR commits no screenshots; the tutanak links the PRs' images. If no screen changed and no preview is open, the tutanak is one line and the run continues with step 3 as usual. The review is not a code job (`kod_isi` unchanged).
**Preview (Bora, 2026-11-29: «Her ekranı önce bana gösterin»):** an item with `"gosterim": true` is built, bekçi-reviewed and made CI-green like any item, but NOT merged. Its PR title starts with «[Önizleme]»; before/after 375 px images are committed under `docs/design/v2/shots/` and linked in the PR body. The item gets `durum: "bora-gorsel-bekliyor"` and `son_deneme.pr` = the PR number, `simdi` is cleared, and the runner moves on to the next item. At most 3 previews may be open at once; with 3 open, step 3 takes only items without `gosterim`. A preview is merged (step 7) only when its item in `durum.json` carries `gorsel_onay: "Bora, <date>: <his words>"` (written by the main session from Bora's chat answer), the latest bekçi ONAY SHA equals the head SHA and every CI gate is green; a rebase or new commit needs a new bekçi verdict first. If Bora asks for changes, the item returns to `sirada` with his words in `not` (the open PR is updated, not replaced). Each run checks open previews right after §4 step 2: a preview whose item has `gorsel_onay` is continued like step 2 (team fix → bekçi → merge); one still waiting for Bora is left alone.
**Evening list (Bora approved 2026-11-29: «Onaylıyorum»):** the first run at or after 19:00 Athens also adds «Günün arayüz değişiklikleri» to its REPORT.md section: FIRST every open «[Önizleme]» PR with its before/after image links and the one question for Bora, THEN every UI PR merged that day (Athens date), one plain-Turkish line each with its image links (or «resim yok»). It then decides its one thing as usual.
**Quota night (Bora, chat, 2026-11-30 about 23:05 Athens, verbatim: «Kanka şöyle bir ricam olacak sabah 05.00 da kota 0 lanıyor son 4 saatimiz var yapabileceğimiz kadar iş yapalım hatta sen bana sormadan arayüz değişikliğide yap %26 lık kotamız var boşuna gitmesin»):** from the merge of this record until 2026-12-01 05:00 Europe/Athens: (a) no daily cap: §4 step 3 ignores `gunluk.kod_isi`, and every run ends with the chain call («zincir») while approved work remains. Jobs started before 05:00 do not count toward the cap of 1 December (12); the count for 1 December starts at 05:00 (this reset is the main session's choice, not Bora's words). (b) Design-plan items with `gosterim: true` that start before 05:00 do not wait for `gorsel_onay` (Bora: «sen bana sormadan arayüz değişikliğide yap»): they merge under the normal rule of step 7, the PR title has no «[Önizleme]», and the before/after 375 px images are still committed under `docs/design/v2/shots/` and linked in the PR body and in REPORT.md so Bora can look afterwards. PLAN.md §8 dependencies still apply. (c) Unchanged: ANAYASA article 1 (every CI gate green and a bekçi ONAY on the head SHA), no `supabase/**` merge, the safety rules, one job at a time per runner. Items with `durum: "calisiyor"` and `sahip: "sag-kol"` are being built by the main session in parallel; the runner skips them.

**Freeze (Bora 2026-11-30, BORA.md decision 5 ★; his words: «Hepsi harika fikirler»):** from 2026-12-15 00:00 up to and including 2027-01-05 (Europe/Athens) only these merge: spray-register work (Μητρώο / «Αρχείο ψεκασμών», its exports and checks, e.g. tp-3 … tp-6, tp-13), backup work (e.g. tp-2) and bug fixes (`hata-*`, `tur: bakim`, main-red maintenance under §4 step 1). Every other item waits: §4 step 3 skips it (no new branch), and an open PR of such an item, previews with `gorsel_onay` included, stays open and unmerged until 2027-01-06. Record PRs (§8) are not affected. The end date 2027-01-05 is the team's proposal; Bora can change it (a dated line here and in `docs/DECISIONS.md`).
**Freeze cancelled (Bora 2026-12-13, chat, verbatim: «15 Aralık–5 Ocak arasındaki takvime bağlı geliştirme ve yayın dondurmasını iptal ediyorum.»; docs/DECISIONS.md 2026-12-13):** the Freeze paragraph above no longer applies. §4 step 3 skips no item because of it, and no open PR is held until 2027-01-06 because of it. Everything else stays: bekçi ONAY on the head SHA, every gate green, previews, SQL never merged or applied by the runner, Bora's approval for live data, money, legal and agricultural safety.
**SQL items (Bora 2026-11-30, BORA.md decisions 15, 21, 23 ★: «ekip SQL dosyasını ve testini yazsın, sen yüklersin»):** items marked `[SQL` (tp-11, tp-12, tp-21, ev-38, ev-46, ar-1d) are built like any item: a new, higher-numbered migration file plus a red test with real `authenticated` owner and worker roles, bekçi, CI green. The runner never applies them and never merges them (§7, Hard stops; CLAUDE.md «Production rules»). When the PR has a bekçi ONAY at its head SHA and every gate is green, the item gets `durum: "pr-acik"` and `son_deneme.pr`, `simdi` is cleared, the report asks Bora to merge and apply, and the runner moves on. Only one SQL PR is open at a time (migration numbers must not collide; Bora: «birer birer»): the next `[SQL` item waits until Bora has merged the previous one.
The cap is for EVERY code job (1, 2 when it needs a team fix, 3, 4): at the cap only reporting is allowed. Maintenance (4) also needs an item with `onay`. Never take an item without `onay`. Never invent a feature. An item that failed twice becomes `engelli` and its question goes to `bekleyen_kararlar`.

## 5. Team (aloni-gelistirme)
Repo agents do not load as agent types in a fresh clone: start a `general-purpose` sub-agent with model `sonnet`, give it the body of `.claude/agents/aloni-gelistirme.md` verbatim as its identity, the environment notes (branch name rule above, push with `-c push.negotiate=true`, PR via `gh api repos/seaevill/Aloni/pulls`, this session's attribution lines), then ONLY: «Koşuya başla. Sıradaki tek işi yap.» After a bekçi RED: pass the reasons verbatim, nothing else (max 2 fixes).

## 6. Bekçi
Same way with `.claude/agents/bekci.md` (read-only; it leaves its own `durum.json`/`defter.md` uncommitted). Give it the team name, branch and head SHA. Then post its decision block VERBATIM as a PR comment that starts with `**Bekçi kararı**` and contains the line `SHA: <head sha>`. That comment is the only valid ONAY record; a new commit on the PR invalidates it.

## 7. Merge (ANAYASA 1)
Wait for CI at most 30 minutes. Merge (squash, `-f sha=<head>`) ONLY if: (for an item with `gosterim: true`, also `gorsel_onay` from Bora recorded in durum.json — see «Preview»); (inside the Freeze window, only register, backup and bug-fix items — see «Freeze»); the PR head SHA equals the SHA in the latest bekçi ONAY comment; every check-run conclusion (check, sql, static, every e2e shard, pr-size, Workers Builds) is success or skipped; no `supabase/**` file; not #508, not «DO NOT MERGE»; QUALITY.md holds. Otherwise leave it open and say why.

## 8. Record + report (every run, also when nothing was done)
A docs-only PR from the record branch that changes ONLY `docs/autopilot/REPORT.md`, `takimlar/*/durum.json`, `takimlar/*/defter.md` (plus `docs/wiki/**` in the weekly audit run) (check `git diff --name-only`). It goes through bekçi like every PR (a short mechanical check: only these files, no secrets, records match GitHub), its verdict is posted with `SHA:` (step 6), and it is merged under step 7.
- `durum.json`: item `durum` and `son_deneme` {tarih, sonuc, pr}, `simdi`, `son_kosu`, `gunluk` {tarih, kod_isi}.
- Bekçi's uncommitted `durum.json`/`defter.md` go into this PR.
- If agents ran, `defter.md` gets one lesson (ANAYASA 5).
- Prepend to REPORT.md, in plain TURKISH (no code words), headed `## <yyyy-mm-dd HH:MM> Atina — yönetici koşusu <RUN>`:
  1. **Uygulamada ne değişti** (screen, button, picture, wording; Greek screen names exactly as on screen)
  2. **Senin için faydası**
  3. **Ne denendi, ne başarısız oldu** (tests in plain words; CI result)
  4. **Önerim** (next improvement, from the queue or evidence)
  5. **Senden gereken karar**
  plus PR links and «birleşti ≠ canlıda». If nothing happened, say exactly why.

## Hard stops (ask Bora, never do)
Production deploy or Cloudflare/Supabase writes · applying SQL or running «Supabase migrate» / weather deploy · any paid service · any message to customers, workers or outsiders · merging `supabase/**` · changing `ANAYASA.md`, `sirket/`, any `kurallar.md` · dose / label / PHI values · a PR over 450 changed lines. The trigger has NO connectors on purpose.

## Final reply (becomes the push notification)
Turkish, at most 5 lines: what changed in the app, PR links, what failed, the decision needed.

**Preview scope and dependencies (Bora 2026-11-29, answer «Yalnızca tasarım planı»):** only design-plan items (`dv-*`, `dt-*` with `gosterim: true`) wait for Bora's look; other visible changes (ev-*, ar-*) follow the normal merge rule. An item whose listed dependency is an unmerged preview waits; take the next independent item instead of building on an unmerged branch.
