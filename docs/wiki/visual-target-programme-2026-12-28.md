# Visual-target programme (2026-12-28)

Started 2026-12-28 in PR #1488 (record PR). Every line below is dated; nothing here says «currently».

## What Bora said

- 2026-12-28, ~05:20 UTC (chat, Turkish), with a side-by-side image: on the left the live «Σήμερα» on the Demo farm, on the right `docs/design/hedef-2026-12-14/img/simera.png`. Verbatim: «bu arayüze en yakın hale gelmemiz için gerekli olan tüm eksiklikleri yerine getirin.Durmak yok ben olmadan tam yetki ilerleme insiyatifine sahipsiniz.Uygulama içindeki bütün ekranları gezin artık şu beta ve amatör görünümünden kurtulun».
- Roughly: close every gap to this interface; full authority to proceed without him; go through every screen and get rid of the beta, amateur look.

## How the sağ kol applies it (2026-12-28; each point reversible by Bora in one message)

1. The drawings in [`docs/design/hedef-2026-12-14/`](../design/hedef-2026-12-14/README.md) are the single visual target for every screen. This confirms the 2026-12-15 reading in [bora-drafts-target-2026-12-14.md](bora-drafts-target-2026-12-14.md). Screens without a drawing follow the same design language.
2. The programme is the `vt-*` items described in `docs/design/hedef-2026-12-14/SPEC-2026-12-28.md`. That spec arrives in a separate PR; as of PR #1488 it is not on main.
3. Visual approval is delegated to the bekçi: before ONAY, each screen PR is compared side by side with its drawing at 375 px. ANAYASA 1 (all CI gates green and bekçi ONAY on the head) and the five safety rules in `CLAUDE.md` are unchanged. No `gorsel_onay` flag is added to queue items as of PR #1488; previews are compared against the drawings later.
4. Open design questions in `takimlar/aloni-gelistirme/durum.json` `bekleyen_kararlar` are answered with the drawing or the recommended option (full list in the 2026-12-28 entry there and in `docs/DECISIONS.md`, 2026-12-28 row). Examples: «ΚΟΠΗ ΣΗΜΕΡΑ» chip as unaccented capital Greek strings, not CSS text-transform; at large text the re-entry (REI) card moves above «Κοπή σήμερα» (safety first); the greeting moves under the date line but its text stays Bora's 2026-12-22 choice «Καλημέρα»; the heading is added but its text stays his 2026-12-22 choice «Σημερινές δουλειές»; «Καυκαλήθρα» on two lines; PRs #1428, #1451, #1453: option (a): first one more fix round on the existing PR (#1428: «79 of 144» → «79 of 288» in DECISIONS; #1451: the bekçi round-2 RED reasons; #1453: fix the clock in the test), then the bekçi gives a verdict; #1479: option (a), the fix is done (fd0ed43c) and the bekçi reviews once more and gives a verdict.
   - Not reopened (2026-12-28): the large «Νέος ψεκασμός» button stays on «Σήμερα» per Bora's 2026-12-24 answer «Seçenek b».
   - New questions asked of Bora on 2026-12-28: should that button now go (the drawing has none); should the texts become the drawing's «Καλημέρα, Bora» / «Τι κάνουμε σήμερα».
5. Not covered and still with Bora (2026-12-28): new Greek or Hindi wording beyond what he approved or what the app already has, safety wording, his earlier explicit choices, money, accounts, production, applying SQL, agronomist sign-offs, legal, deleting data. Named open items: e-mail provider (lp-17), SQL items, agronomist sign-offs, deleting the extra remote branch `1227-hata-181h-today-order-line`.

## Queue effects (PR #1488, 2026-12-28)

- rk-1: `bora-bekliyor` → `sirada`; hata-181f (#1451) and hata-181g (#1453): `bora-bekliyor` → `pr-acik` (PRs open; next step: the sağ kol gives the team one more fix round on the existing PR, no new PR, then the bekçi gives a verdict); each with a dated note.
- hata-185 and hata-181h (#1479, «Καυκαλήθρα», tab labels): dated notes; hata-181h goes from `sirada` (main) to `pr-acik` until the bekçi has reviewed #1479 again.
- The same PR carries over the records of the unmerged record PR #1480 (bekçi counter, notes, hata-187e, hata-187f) and supersedes it.

## Related

- [bora-drafts-target-2026-12-14.md](bora-drafts-target-2026-12-14.md): how the drawings came about (2026-12-14) and the 2026-12-15 reading.
- [owner-preferences.md](owner-preferences.md): Bora's dated preferences, including the 2026-11-29 «show me every screen first» line that point 3 above narrows.
