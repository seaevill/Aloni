# Aloni company wiki

Long-lived memory of how this repo is run. English. Started 2026-11-28.

**Rule for every page:** every claim carries a date and a source (PR number, commit, or file path with the commit it was read at). Never write «currently» or «now» without a date. When something changes, add a new dated line; do not rewrite history. Decisions still go to `docs/DECISIONS.md`; this wiki explains and links, it does not replace it.

## Operations

- [management-loop.md](management-loop.md): the one scheduled runner «Aloni yönetici», the `lock/aloni` lock, one decision per run, bekçi verdict bound to a SHA, record PRs (as of 2026-11-28).
- [recurring-problems.md](recurring-problems.md): problems that came back more than once (45-minute rule vs the main session's own PRs, proxy 403s, the MMDD branch hook, bekçi catching unapproved scope, stale STATUS numbers) and the known workaround for each.

## People

- [owner-preferences.md](owner-preferences.md): what Bora wants from the team, dated: autonomy with hard stops, plain Turkish reports, farmer feedback of 2026-11-27.

## Evaluations

- [evaluation-2026-11-28.md](evaluation-2026-11-28.md): five-part independent evaluation of main 682c32d, scores and where its findings went (queue items ev-1 … ev-54).

## Research

- [research-2026-11-28.md](research-2026-11-28.md): product research of 2026-11-28 (what to improve and add for the farmer), top five features, where the `ar-*` queue items came from.

## Design

- [design-v2.md](design-v2.md): the 2026-11-28 design council, the agreed plan `docs/design/v2/PLAN.md`, height and tap targets, the `dv-*`/`dt-*` queue items, superseded items, and the runner's daily design review (as of 2026-11-29).
- [bora-drafts-target-2026-12-14.md](bora-drafts-target-2026-12-14.md): 2026-12-14, the recovery redesigns were briefed without Bora's own drafts; the finished-app picture redrawn from them (`docs/design/hedef-2026-12-14/`), proposed as the single target, waiting for his answer.

## Meetings

- [meeting-2026-11-30.md](meeting-2026-11-30.md): five-seat team meeting on main 7db392a (farmer, worker, design, reliability, product), merged findings M01–M70, where they went in the queue (hata-6 … hata-28, tp-1 … tp-20, dv-29 … dv-37) and Bora's decision list (as of 2026-11-30).
- [night-2026-11-30.md](night-2026-11-30.md): Bora's emergency night (23:40 → 05:00 Athens): tracks, the main session's choices (bekçi fast mode, CI gate, rollback point 522cdae) (as of 2026-11-30).

## Programmes

- [launch-program-2026-12-13.md](launch-program-2026-12-13.md): Bora's 2026-12-13 market-launch programme: seven research seats, synthesis, then UI and feature development as previews; freeze and production limits (as of 2026-12-13).
- [marathon-2026-12-13.md](marathon-2026-12-13.md): Bora's 2026-12-13 marathon (freeze cancelled, quality-based release) and the product recovery mode the same evening (five screens redesigned, measured); Codex as PR reviewer (as of 2026-12-13).
- [visual-target-programme-2026-12-28.md](visual-target-programme-2026-12-28.md): Bora's 2026-12-28 instruction (close every gap to the drawings in `docs/design/hedef-2026-12-14/`, full authority, every screen); visual approval delegated to the bekçi at 375 px; `vt-*` items from `SPEC-2026-12-28.md`; which open questions it answered (as of 2026-12-28).
