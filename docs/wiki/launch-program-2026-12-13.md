# Market-launch programme (started 2026-12-13)

Every line is dated and cites its source. Decisions live in `docs/DECISIONS.md`; this page explains and links.

## Origin

- 2026-12-13, Bora (chat, invoking /chief-of-staff) asked the whole team to go into the latest app: detailed UI development and feature development; every step needed to put the app on the market, with the gaps; research from the eyes of a farmer, an app user and a marketing expert; the same from the company's own staff. Verbatim in `docs/DECISIONS.md` 2026-12-13; queue items lp-1 … lp-8 in `takimlar/aloni-gelistirme/durum.json`.

## Plan (as of 2026-12-13, main f5493b6)

1. Seven research seats run in parallel, each on the Demo farm only: farmer (lp-1), app user (lp-2), marketing expert (lp-3), launch readiness (lp-4), product and UI plan (lp-5), development team and bekçi (lp-6).
2. A synthesis (lp-7) builds the launch roadmap, the gap list, the UI and feature order and Bora's decision list. Seat reports and synthesis go to `docs/urun/2026-12-13-pazara-cikis/` in one docs PR with bekçi review.
3. Development (lp-8): each visual change is a comparative preview (320/375/390/430 px) that Bora approves; red test first, bekçi ONAY on the head SHA, every CI gate green.

## Limits that hold (as of 2026-12-13)

- Production is Bora's: Claude never reads or writes it; SQL PRs are merged and applied by Bora (CLAUDE.md «Production rules»).
- Money, accounts, store publishing and anything irreversible go to Bora first (CLAUDE.md «Who you work with»).
- Freeze: Bora 2026-11-30 (decision 5 ★, `docs/meetings/2026-11-30/BORA.md`): from 2026-12-15 00:00 to 2027-01-05 (Athens) only spray-register, backup and bug-fix merges (`docs/autopilot/YONETICI.md` «Freeze»). On 2026-12-13 the sağ kol read Bora's new directive as not lifting it and asked him.
- New previews made after the 2026-12-11 delegation need Bora's yes per PR (DECISIONS 2026-12-11, 11 Dec record).

## Open at the start (2026-12-13)

- Previews waiting for Bora: #1289, #1291, #1293, #1295.
- Bora's open questions: where orders are written (op-3 question 1), `today.*` budgets (op-2b), Orders tap budgets (op-4b), the security SQL pre-checks (RUNBOOK §22, §17/§18) and #922.

## Related

- [research-2026-11-28.md](research-2026-11-28.md), [meeting-2026-11-30.md](meeting-2026-11-30.md), [design-v2.md](design-v2.md), [owner-preferences.md](owner-preferences.md).
