# Bora's drafts as the visual target (2026-12-14)

## What happened

- 2026-12-14 (chat, Turkish): Bora said he could no longer see constructive changes when he opened the app, and asked for a concrete picture of the finished app.
- 2026-12-14: the main session sent three drawn mock screens. Bora answered, verbatim: «Çok komedisiniz ya o kadar size taslak attım proje başlamadan önce arayüz için senin bana gönderdiğin son 3 resim mi sein bitmesini planladığın aplikasyon ?» The three mocks had ignored his pre-project drafts.
- 2026-12-14: the main session checked the briefs. The product-recovery items rk-1 … rk-5 (`durum.json` at `seaevill/Aloni@425d5f49c`, and `docs/urun/2026-12-13-maraton/01-urun-kurtarma.md`) never point the team at `reference/images/` or `reference/prototype/`; the developers started from the existing code. Earlier design documents did use the prototype (`docs/design/design-sprint-2026-11-21.md`, `docs/design/prototype-map.md`, `docs/design/target-fieldwise-megara/README.md`).
- 2026-12-14: the finished-app picture was redrawn from his drafts, side by side with them: [`docs/design/hedef-2026-12-14/`](../design/hedef-2026-12-14/README.md). Bora was asked whether these drawings become the single target for every screen, starting with «Σήμερα». No answer as of this page's PR.

## Lesson (2026-12-14, main session; not yet a rule)

- Bora's drafts (`reference/images/1-4`, `reference/prototype/`) are the visual target. A redesign brief that does not link them, and a review that does not compare the result side by side with them, can drift for weeks without anyone noticing.
- Proposed working rules, waiting for Bora's yes: (1) one drawing per screen is that screen's only target; (2) before ONAY, the bekçi puts the preview next to the drawing; (3) one screen at a time, «Σήμερα» first, with a one-message rollback.
- The rk-1 … rk-5 previews (PRs #1334–#1339, #1342–#1344) were built before this; they are held until Bora answers, then compared with the drawings.

- 2026-12-15: Bora wrote «Arayüz için tam yetkiye sahipsin zaten»; the sağ kol read it as his answer to the 14 Dec question. On that reading the drawings became the target; rk-1 («Σήμερα») went back to `sirada` with a brief that links `img/simera.png` and his drafts; rk-2 … rk-5 wait for rk-1. The three working rules sit in the item briefs (`durum.json`) until the next `/denetim`, because `kurallar.md` changes need Bora's yes there. Supersedes the «waiting for Bora's yes» status above.
- (2026-12-28 update) rk-1 is `bora-bekliyor` and rk-2 … rk-5 are `ertelendi` (`takimlar/aloni-gelistirme/durum.json` at 2ed69a8); the last attempt recorded for rk-1 is part 4c, #1426 (2026-12-25). The rk-5 preview #1334 is still open (GitHub, read 2026-12-28).
- (2026-12-28 update) Bora's newer visual-target programme («vt», PRs #1489 and #1490) is only proposed: both PRs are open.
- (2026-12-29, superseded) The sağ kol's 2026-12-28 reading of Bora's «tam yetki» message (the bekçi compares each screen with its drawing instead of Bora's visual approval), written only in the unmerged record PR #1488, does not apply. Bora's written order of 2026-12-29 §0.6: «Görsel değişiklikleri önce mevcut preview prosedürüyle göster; gorsel_onay olmadan merge etme, max 3 açık preview» and «Prompt yeni görsel tasarım için otomatik merge izni değildir». Screen work toward the drawings goes through YONETICI «Preview» and waits for his `gorsel_onay`; the drawings stay the visual target. #1488, #1489 and #1490 were closed unmerged (GitHub, read 2026-12-29); `docs/DECISIONS.md` 2026-12-29.

## Related

- [owner-preferences.md](owner-preferences.md): 2026-12-01 «birleşsin kanka» approved the design-v2 mockup as the target look; whether the 2026-12-14 drawings replace it is Bora's answer.
- [marathon-2026-12-13.md](marathon-2026-12-13.md): the product recovery mode that started rk-1 … rk-5.
