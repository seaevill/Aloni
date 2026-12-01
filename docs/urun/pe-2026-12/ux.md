# UX review: Σήμερα as the daily hub (UX designer, incl. content design)

Evidence comes from `$S/pe/evidence/`: main bc05bca, season Demo, Chromium 375×812, Fri 20 Nov 2026 12:30 Athens unless stated. KLM numbers are estimates. Code was read on `origin/main` (Today.tsx, WeatherCard.tsx, QuickAdd.tsx, the i18n files). The ~1,800-word budget covers sections 1–5; Appendices A and B are the extra items this role was asked for.

## 1. Verdict

- **Helps most today:**
  - The safety lines open the page: the dark-red re-entry bar, and the unknown wait with «Δείτε γιατί».
  - The «Κοπή σήμερα» sheet is a compact grouped list (O3-A: 1 tap, 10 px).
  - All 22 tappable rows on Σήμερα are at least 56 px high.
- **Costs most:**
  - The first screen (0–755 px) gives 259 px to weather and admin, and 0 px to order gaps and jobs. Those morning facts sit 439–705 px down.
  - Facts repeat (D1–D12) on a 2,080 px page.
  - After a harvest is saved, its confirmation is off screen (B1).
  - The «+» covers content.

## 2. Findings

| # | What | Evidence | Who | How often |
|---|---|---|---|---|
| F1 | **Morning facts are below the fold.** The first 755 px hold weather 126 px, records/admin 133 px (register line + button pair), orders 0, jobs 0. At 07:00 «Για σήμερα λείπουν 48 κλούβες…» is at y 1138, which takes a 439 px scroll. The overdue jobs end at y 1460, which takes 705 px. The 5-day strip (61 px) is the least urgent item, yet it sits at the top. | today-inventory.md rows 7–15, 19–21, 33, 37–38 and the class table | Bora, sending crates and workers out | daily, 07:00 |
| F2 | **Safety at first glance is partial.** The urgent line shows 1 of the 2 unknown waits: Ράχη. Ανατολικό appears only inside the fold. The line names the field but not the crop. The count «6 … σε αναμονή ή με άγνωστη αναμονή» is at y 1047, behind a fold. An unknown wait blocks a harvest just as a running wait does, but its line has no fill. | rows 16–18, 31; O1-A/B «partly»; today-el-noon-first.png | Bora and the workers he instructs | daily |
| F3 | **The same facts repeat.** The temperature appears twice (D1) and the date twice (D2). Ράχη appears 2–3 times (D3). «ελεύθερη» appears 5 times under a heading that already says «Χωρίς αναμονή» (D4). Overdue jobs appear 3 times (D7). Today's spray appears 3–4 times (D8). «1 δουλειά» sits next to «Αναλυτικά (2)» (D8b/B5). One harvest of 12 crates is told in 3 sentences (D12). | duplicates.md | Bora | daily |
| F4 | **The floating «+» covers content and repeats the pair.** It sits at viewport y 668–724, over cut rows 1–2 (y 631–763). It covers «19 κλούβες» (el) and the «serbest» chip (tr). It covers «Ανατολικό» in the held fold, and «25%» after a save. The QuickAdd «hop/away» logic and the queue items hata-38, ev-23, dv-37 and is-6b-4(c) show this keeps coming back. | today-el/tr-noon-first.png, today-held-open-view.png, diag-O4-right-after-save.png | Bora | daily |
| F5 | **The harvest confirmation is off screen, and the form is long.** O4 takes 6 taps, 3 choices, 2 characters and a 364 px scroll. It then returns to scrollY 1115 with the confirmation at −983 px. In W2 the worker's confirmation is at −691 px. Held chips wrap to 3–4 lines and push «Κλούβες» down. With no visible feedback, people may save twice, and an append-only duplicate inflates the store. | O4, W2, B1, form-harvest-el-full@2x.png | Bora, workers | several times a day |
| F6 | **Orders and loads take a lot of effort.** O7 needs a 2,214 px scroll because «Πελάτες» is at the bottom of the tab. In B2 the client page says «Δεν υπάρχουν παραγγελίες», and a new order creates a second card. «Φορτώθηκε» exists only per crop, inside a crop sheet: O8 takes 4 taps and 1,658 px. The per-client list shows no load state (L13). After 12:00, today's loads cannot be marked (O8-noon). | O2, O7, O8, O8-noon; L13, L15; B2 | Bora | daily / weekly |
| F7 | **One safety time is worded three ways.** The same re-entry time reads «Επανείσοδος **έως**», «είσοδος **μετά τις**» and «Επανείσοδος **από**». «έως» can be read as "allowed until". The end of a waiting period has 6 wordings. The harvest chip «Σέσκουλα έως Τετ 25 Νοε» does not say what ends. | language-samples #5, #54, #58, #59, #61; E3, E4 | Bora, workers | daily |
| F8 | **Labels promise something else.** «+ Ανάθεση» opens a spray-only form, so weeding cannot be assigned (O5). The button says «Νέος ψεκασμός» but the save button says «Καταγραφή ψεκασμού». «Φορτώθηκε» is an action that reads like a state. The register line looks like body text, yet tapping it jumps to the Άλλα tab. The error message lists fields that are already filled (B4). The owner sees «Εργασίες»; the glossary word is «δουλειές». | #9, #20, #56, #62; row 19 opens #/demo/more; B4; O5 | Bora | daily / weekly |
| F9 | **«Ίδια με την ετικέτα» is offered for unsigned and blocked labels.** dv-25's own text says «yalnızca imzalı tek değer» (signed single value only). As it stands, an unsigned dose is one tap away. | B10, O6-unsigned, O6-incomplete | Bora; safety rules 1 and 3 | weekly |
| F10 | **Turkish and English slips.** tr «Nedenine bak» uses «sen», but VOICE requires «siz». tr «Kasa» means both the cash book and a crate. tr «Gösterim saatleri» reads as cinema showtimes. tr uses «çalışan» and «Son hasat» where VOICE says «işçi» and «kesim». en mixes «Tasks» and «Jobs», and «short» and «missing». | #7, #15, #19, #36, #49, #64, #68; tr `spray.error.fill` | Bora (he reads tr) | daily |

## 3. Proposals, ranked

### P1. Rebuild the Σήμερα first screen around Bora's three asks

I recommend design C (three fixed zones); A and B are the alternatives (Appendix B).

- **benefit:** These move into the first 755 px:
  - the loads gap, with per-crop shortfalls (now at y 1138);
  - the first overdue job (now at y 1318);
  - every unknown wait (now 1 of 2);
  - the held count (now at y 1047, folded).

  The morning check needs no scrolling instead of about 705 px. The page shrinks from 2,080 px to about 1,750 px (estimate). Re-entry and unknown-wait rows stay first.
- **rough cost:** M–L (about 3 PRs of ≤ 450 lines).
- **risks:**
  - **Safety:** re-entry rows are never capped. Unknown waits are capped at 3, and «+N ›» opens the full list. The unknown style must read as blocking (dashed border, «?», the word).
  - **Permissions:** the orders zone is owner-only, and the existing worker test still applies.
  - **Offline and data:** none; everything is already computed locally.
- **success measure:**
  - A first-screen contract e2e test (dv-29) at 375×812, in el, tr and en, at 07:00, 12:30 and 18:00: every listed item lies between y 0 and 755.
  - The height budget stays at or below 1,800 px.
  - A timed session with Bora on his iPhone over 3 mornings, current screen against the preview. He answers «Πού δεν μπαίνει κανείς; Πόσες κλούβες λείπουν; Ποιος αργεί;» and we note the seconds and the errors.
- **queue:** dv-29, ev-23, ev-25, is-6b-4, dv-37.

### P2. Record a harvest from the free cut row, with the confirmation in view

- **benefit:**
  - O4 goes from 6 taps, 3 choices and 364 px of scroll to 5 taps, 2 choices and no scroll.
  - The confirmation moves from −983 px (owner) and −691 px (worker) into view.
- **rough cost:** S–M.
- **risks:**
  - Held, unknown and planned rows get no button; an escape test checks this.
  - Worker and destination have no defaults (tp-14).
  - Records stay append-only.
  - Whether iOS opens the keypad on autofocus is unknown, so test it in WebKit.
- **success measure:**
  - An e2e tap budget of 5 or fewer.
  - The confirmation's box lies inside the viewport for both owner and worker.
  - Bora counts duplicate harvests in Ιστορικό each week, with 0 as the target.
- **queue:** dv-24, ev-48, tp-14. B1 needs a new bug id.

### P3. One add row, and no floating circle over content

The add row reads «Καταγραφή ψεκασμού | Καταγραφή συγκομιδής | +», and its «+» opens the existing QuickAdd sheet. While this row is on screen, the floating «+» is hidden. Once the row has scrolled away, the «+» becomes a 56 px full-width strip docked above the tab bar.

- **benefit:** Rows covered at first glance go from 2 to 0. The hop logic is no longer needed on Σήμερα.
- **rough cost:** S.
- **risks:**
  - It needs Bora's answer on dv-37; on 28 Nov he chose to keep both.
  - The dock takes 56 px of the screen.
  - Παρατήρηση must stay reachable (hata-38).
  - The three buttons must fit at 320 px, perhaps with the icon above the label.
- **success measure:** An e2e scan every 100 px of scroll, at 320, 375 and 390 px, in el, tr and en: no text or chip touches the «+» or the dock.
- **queue:** dv-37, hata-38, ev-23.

### P4. One wording per safety fact

- **Live re-entry line:** «μην μπείτε πριν από {d}». This needs dt-11; the fallback that uses only glossary terms is «επανείσοδος μετά τις {d}».
- **Record screens:** «είσοδος μετά τις / κοπή μετά τις».
- **Held chips:** «σε αναμονή έως {d}».

- **benefit:** The re-entry time is worded 1 way instead of 3. The end of a waiting period is worded 2 ways instead of 6.
- **rough cost:** S–M.
- **risks:**
  - The meaning stays the same: the same time and the same block.
  - The agronomist reads it first, and the Hindi changes at the same time (tp-17).
  - The tests that pin the old texts are updated, not loosened.
- **success measure:**
  - A unit test bans the old keys.
  - Read-aloud check: Bora and one worker answer «Μπορείτε να μπείτε στα Πευκάκια Σάββατο 08:00;» correctly from the screen.
- **queue:** dl-1 (PRs 6–7), dt-2, dt-11, tp-17.

### P5. Orders: shorter paths, after fixing B2

- «Πελάτες» becomes an app-bar action on Παραγγελίες.
- Client names in the dispatch cards become tappable (L15).
- On Σήμερα, the per-crop shortfall chips open the existing crop sheet, where «Φορτώθηκε» becomes a checkbox.

- **benefit:**
  - O7 goes from 2,214 px of scroll to 400 px or less.
  - O8 goes from 4 taps and 1,658 px to 3 taps and no scroll.
- **rough cost:** S–M.
- **risks:**
  - B2 (the client-id bug) must be fixed first.
  - Orders stay owner-only.
  - It is unknown whether the client card can show «φορτώθηκαν N». VOICE lists only day, slug and crates for `store_out`, with no client field, and a data change is out of scope.
- **success measure:** e2e scroll and tap budgets.
- **queue:** dv-27, dv-11, ev-25.

### P6. Rewrite the 15 worst strings (Appendix A)

- **benefit:** Each line starts with the plain action, and the Turkish slips in F10 are gone.
- **rough cost:** S per screen, inside the VOICE rollout.
- **risks:** Safety strings 1–6 keep their exact meaning, with an agronomist check and a Hindi check.
- **success measure:**
  - Bora marks each string «έτσι το λέω / όχι»; the target is at least 12 of 15.
  - The glossary and i18n tests stay green.
- **queue:** dl-1, dt-2, dt-10, dt-11.

### P7. «Τι έγινε σήμερα»: one sentence per fact

- **benefit:**
  - After one 12-crate harvest, the crates appear in 1 sentence instead of 3.
  - For one job, the fold reads «Αναλυτικά (1)» instead of «(2)» (B5).
  - «Καθυστερούν 2 δουλειές» is dropped; the jobs block already shows it.
  - About 90 px are saved.
- **rough cost:** S.
- **risks:** The VOICE §3 rules stay: nothing is guessed, and «άγνωστο» is never shown as 0.
- **success measure:** An e2e test checks that «12» appears once in the block.
- **queue:** dl-1 PR 3, is-6b-4.

### P8. Offer the label-dose copy only for a signed single value

- **benefit:** Removes the one-tap path to an unsigned or blocked dose (F9).
- **rough cost:** S.
- **risks:** None for safety; this only tightens the rule.
- **success measure:** In an e2e test the button is missing in O6-unsigned and O6-incomplete, and present in O6.
- **queue:** dv-25, ev-40.

### Effort in the core flows: baseline → target

No safety check is removed.

| Flow | Baseline | Change | Target |
|---|---|---|---|
| Morning check (safety, crate gap, late jobs) | 0 taps, ~705 px | P1 | 0 taps, 0 px |
| O1 safety detail | 1 tap, 403–618 px | counts at first glance | 0 px for the counts; 1 tap for the detail |
| O4 owner harvest | 6 taps · 3 choices · 364 px · confirmation hidden | P2 | 5 · 2 · 0 px · confirmation visible |
| W2 worker harvest | 7 taps · 1,076 px · confirmation hidden | confirmation fix; dv-22 | confirmation visible; first own job at 450 px or less (PLAN) |
| O6 spray record | 7 taps · 5 choices · 909 px | plantings grouped by field (dv-31); label card stays | 7 · 5 · about 450 px or less (estimate) |
| O5-spray assign | 6 taps · 3 choices · error lists filled fields | date chips (dv-25); error names only the missing fields | 6 taps, no date picker |
| O7 add order | 6 taps · 2,214 px | P5 | 6 taps · 400 px or less |
| O8 mark loaded | 4 taps · 1,658 px | P5 | 3 taps · 0 px |

## 4. Must not change

- Re-entry and unknown-wait lines stay first and at first glance. Re-entry rows are never capped.
- Red with a lock means only «do not enter / do not cut».
- Held and unknown plantings never count as supply.
- «άγνωστο» is never shown as 0.
- The «Αν είναι ώριμες, δεν το ξέρουμε» caveat goes wherever free plantings are counted.
- Dose, worker and destination never get a default.
- The label card is shown before any dose.
- Records stay append-only: no "undo" may drop a saved record.
- The Demo ribbon stays (rule 4).
- Touch targets stay at least 56 px for the owner and 72 px for workers.
- Workers never see orders, clients or prices.
- The design identity stays: paper/white/ink, grouped lists, status pairs, the app bar and the Συνθήκες card.

## 5. Questions only Bora (or his agronomist) can answer

1. At what time do the crates actually leave, and do you ever load after 12:00? The answer decides the 12:00 switch, design B and O8-noon.
2. Which phrase do you and your workers actually say: «Μην μπείτε πριν από…» or «Επανείσοδος μετά τις…»? For the agronomist: does a spray's re-entry period apply to the whole field, or only to the sprayed planting (B7, Κόλιανδρο on Πευκάκια)?
3. After seeing the previews: which first screen do you want, A, B or C? Should the floating «+» stay as it is, or become the add row plus a dock (dv-37)?

---

# Appendix A — The 15 worst strings, rewritten (el / tr / en)

How to read this:
- «=» means the string stays as it is.
- Strings 1–6 are safety-related. Their meaning is unchanged; the agronomist checks them, and the Hindi moves with them.
- Turkish templates avoid case suffixes on a variable time («09:00'dan» vs «12:00'den» depends on how the number is read).
- **NC** means a native check is needed.

1. **Re-entry, live line** (`rei.today.running`; Σήμερα, parcel page, worker)
   - **Now:** el «Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00» · tr «Πευκάκια · Tarlaya giriş: 21 Kas Cmt, 09:00 sonrası» · en «Πευκάκια · Re-entry until Sat 21 Nov, 09:00».
   - **New:** el «Πευκάκια: μην μπείτε πριν από Σάβ 21 Νοε, 09:00» (**NC**; «Μην μπείτε» waits for dt-11; fallback «Πευκάκια: επανείσοδος μετά τις Σάβ 21 Νοε, 09:00») · tr «Πευκάκια: tarlaya girmeyin · giriş 21 Kas Cmt, 09:00 sonrası» · en «Πευκάκια: do not enter before Sat 21 Nov, 09:00».
   - **Why:** «έως» can read as "allowed until". Ιστορικό writes the same time with «από». The Hindi glossary already says "do not enter until".

2. **Spray in the timeline and in Ιστορικό** (`timeline.spray` + history card)
   - **Now:**
     - el «Ψεκασμός: Αζοξυστροβίνη 25% SC · Σπανάκι · είσοδος μετά τις Σάβ 21 Νοε, 09:00 · συγκομιδή μετά τις Παρ 4 Δεκ, 09:00 09:00» and «Αναμονή λήγει … · Επανείσοδος από …»
     - tr «… giriş şundan sonra: … · hasat şundan sonra: … 09:00 09:00»
     - en «… re-entry after … · harvest after … 09:00 09:00» and «Re-entry from …»
   - **New** (two lines, on both screens):
     - el «Ψεκασμός · Σπανάκι · Αζοξυστροβίνη 25% SC» / «Είσοδος μετά τις Σάβ 21 Νοε, 09:00 · κοπή μετά τις Παρ 4 Δεκ, 09:00»
     - tr «İlaçlama · Ispanak · Azoksistrobin %25 SC» / «Tarlaya giriş 21 Kas Cmt, 09:00 sonrası · kesim 4 Ara Cum, 09:00 sonrası»
     - en «Spraying · Spinach · Azoxystrobin 25% SC» / «Entry after Sat 21 Nov, 09:00 · cutting after Fri 4 Dec, 09:00»
   - **Why:** one framing on record screens; the doubled «09:00 09:00» goes; tr «şundan sonra» sounds translated.

3. **Held chip in the harvest form** (`harvest.chip.until`)
   - **Now:** el «Σέσκουλα έως Τετ 25 Νοε, 09:00» · tr «Pazı 25 Kas Çar, 09:00 tarihine kadar» · en «Swiss chard until Wed 25 Nov, 09:00».
   - **New:** el «Σέσκουλα · σε αναμονή έως Τετ 25 Νοε, 09:00» · tr «Pazı · beklemede, bitiş 25 Kas Çar, 09:00» · en «Swiss chard · waiting period until Wed 25 Nov, 09:00».
   - **Why:** "crop until date" can read as "available until". The new text names the state; the lock icon stays.

4. **Unknown-wait line** (`today.urgent.unknown` + `today.urgent.action`)
   - **Now:** el «Άγνωστη αναμονή · Ράχη» + «Δείτε γιατί» · tr «Bekleme süresi bilinmiyor · Ράχη» + «Nedenine bak» · en «Unknown waiting period · Ράχη» + «See why».
   - **New:** el «{crop} · Ράχη: άγνωστη αναμονή» + «Δείτε γιατί» (Demo: «Ρόκα · Ράχη: …») · tr «{crop} · Ράχη: bekleme süresi bilinmiyor» + «Nedenini görün» · en «{crop} · Ράχη: waiting period unknown» + «See why».
   - **Why:** names the planting (the crop is already computed in `urgent.crops`); «bak» is «sen».

5. **Held/unknown fold** (`ui.today.holdUnknown`, one/other forms)
   - **Now:** el «6 φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» · tr «6 ekimde bekleme sürüyor ya da bekleme süresi bilinmiyor» · en «6 plantings waiting or with an unknown waiting period».
   - **New:** el «4 σε αναμονή · 2 με άγνωστη αναμονή» · tr «4 ekim beklemede · 2 ekimin bekleme süresi bilinmiyor» · en «4 waiting · 2 with unknown waiting period».
   - **Why:** two numbers the app already splits; shorter; no «ή».

6. **Supply line on the board** (`tomorrow.supply`; parts equal to 0 are left out)
   - **Now:** el «Έτοιμες φυτεύσεις: 1 · σε αναμονή (δεν μετρούν): 0 · άγνωστες (δεν μετρούν): 0» · tr «Hazır ekim: 1 · beklemede (sayılmaz): 0 · bilinmeyen (sayılmaz): 0» · en «Ready plantings: 1 · on hold (not counted): 0 · unknown (not counted): 0».
   - **New:** el «1 φύτευση χωρίς αναμονή · 1 σε αναμονή (δεν μετράει)» (**NC**) · tr «1 ekimde bekleme yok · 1 ekim beklemede (sayılmaz)» · en «1 planting with no waiting period · 1 waiting (not counted)».
   - **Why:** «Έτοιμες / Hazır / Ready» suggests ripe (VOICE principle 4); now there are three labelled zeros on every card.

7. **Spray-register row** (row 19, now with a chevron)
   - **Now:** el «Αρχείο ψεκασμών: 10 εγγραφές χρειάζονται συμπλήρωση» · tr «İlaçlama kaydı: 10 kayıt tamamlanmalı» · en «Spray register: 10 records need completing».
   - **New:** el «Συμπληρώστε 10 εγγραφές στο αρχείο ψεκασμών ›» (**NC**) · tr «İlaçlama kaydında 10 kaydı tamamlayın ›» · en «Complete 10 records in the spray register ›».
   - **Why:** the action comes first; today the row is tappable but looks like plain text.

8. **Spray button** (`spray.add`)
   - **Now:** el «Νέος ψεκασμός» · tr «Yeni ilaçlama» · en «New spray».
   - **New:** el «Καταγραφή ψεκασμού» · tr «İlaçlama kaydet» · en «Record spraying».
   - **Why:** it becomes the twin of «Καταγραφή συγκομιδής / Hasat kaydet» and matches the save button; «new spray» can read as planning one.

9. **Assign button** (`job.assign.short`)
   - **Now:** el «+ Ανάθεση» · tr «+ Ata» · en «+ Assign».
   - **New:** el «+ Ανάθεση ψεκασμού» · tr «+ İlaçlama ata» · en «+ Assign spraying».
   - **Why:** the form plans sprays only (O5); the label should say so.

10. **Overdue job card** (rows 37–38)
    - **Now:** el «Πράσο · Ανατολικό · Ελένη · Κυρ 15 Νοε / Καθυστερεί 5 ημ.» · tr «Pırasa · Ανατολικό · Ελένη · 15 Kas Paz / 5 gün gecikmiş» · en «Leek · … / 5 days late».
    - **New:** el «Ψεκασμός · Πράσο · Ανατολικό» / «Ελένη · Κυρ 15 Νοε · καθυστερεί 5 ημέρες» (**NC**) · tr «İlaçlama · Pırasa · Ανατολικό» / «Ελένη · 15 Kas Paz · 5 gün gecikti» · en «Spraying · Leek · Ανατολικό» / «Ελένη · Sun 15 Nov · 5 days late».
    - **Why:** the card now says what the job is (the job kind is stored) and drops the abbreviation «ημ.».

11. **Jobs heading** (`tasks.title`)
    - **Now:** el «Εργασίες» (worker: «Δουλειές») · tr «İşler» · en «Tasks» (worker: «Jobs»).
    - **New:** el «Δουλειές» · tr = · en «Jobs».
    - **Why:** the glossary of 2026-12-01 uses «δουλειά/δουλειές»; one word for owner and worker.

12. **Missing-fields error** (`job.error.fill`, `spray.error.fill`; it names only the empty fields)
    - **Now:** el «Συμπληρώστε ό,τι λείπει: φυτείες, προϊόν, εργάτη, ημερομηνία, δόση και μονάδα.» · tr «Eksikleri doldurun: ekim, ürün, işçi, tarih, doz ve birim.» (the spray form says «çalışan») · en «Fill in what is missing: plantings, product, worker, date, dose and unit.»
    - **New:** el «Συμπληρώστε: δόση, μονάδα δόσης.» (**NC**) · tr «Eksik: doz, doz birimi.» · en «Still missing: dose, dose unit.»
    - **Why:** B4; «φυτείες» should be the glossary's «φυτεύσεις»; «çalışan» should be «işçi». The dose is still typed, or copied from a signed label; it never gets a default.

13. **Spray form start label** (#55)
    - **Now:** el «Ημερομηνία και ώρα έναρξης του ψεκασμού» · tr «İlaçlamanın başlangıç tarihi ve saati» · en «Start date and time of the spraying».
    - **New:** el «Πότε ξεκίνησε ο ψεκασμός;» · tr «İlaçlama ne zaman başladı?» · en «When did the spraying start?»
    - **Why:** the same voice as the harvest form's «Πού πήγαν οι κλούβες;».

14. **Money row** (Άλλα → Ταμείο)
    - **Now:** el «Ταμείο» · tr «Kasa» · en «Money».
    - **New:** el = · tr «Gelir–gider» · en «Income and expenses».
    - **Why:** everywhere else in the app, tr «kasa» means a crate.

15. **Weather hourly note** (`ui.weather.hourly.demo`)
    - **Now:** el «Ενδεικτικές ώρες – δεδομένα επίδειξης, όχι πραγματική πρόγνωση» · tr «Gösterim saatleri – demo verisi, gerçek tahmin değil» · en «Illustrative hours – …».
    - **New:** el = · tr «Örnek saatler – demo verisi, gerçek tahmin değil» · en «Sample hours – demo data, not a real forecast».
    - **Why:** tr «gösterim saatleri» means cinema showtimes.

Next in line:
- «Φορτώθηκε» shown as a checkbox (#62).
- The worker tab «Σημείωση» becomes «Παρατήρηση» (#69, dt-10).
- The store note (#44).
- tr «Son hasat» becomes «Son kesim» (#15).
- en «short» vs «missing» (#36).
- «Αποστολή ανά πελάτη» (#39).
- The English word order in #27.

---

# Appendix B — Three Σήμερα designs (375×812, Demo, 12:30 unless stated)

## Component heights used

These come from the inventory. Estimates are marked «≈».

| Item | Height |
|---|---|
| App bar | 52 |
| Demo ribbon | 36, plus an 8 px gap |
| Subtitle | 20 |
| Grouped row, one line | 56 |
| Grouped row, two lines | 66 |
| Re-entry bar | 67 |
| Add row | 72 |
| Card padding | 12–16 |
| Tab bar | 755–812 |

On a real farm there is no ribbon, so everything moves up 44 px.

**Safety facts at first glance today.** These are the inventory rows of class «safety», rows 16–18: the re-entry line for Πευκάκια, and «Άγνωστη αναμονή · Ράχη» with «Δείτε γιατί». All three designs keep both, add the second unknown wait, and style unknown waits as blocking. Rows 22–25 (cut count, heading, caveat, first free row) are class harvest/cut.

## Shared clean-up in all three designs

- **Weather (rows 6–15).** The four tiles and the 5-day strip become one row: «3–17 °C · άνεμος 6, ριπές 14 km/h · 0 mm ›», 56–66 px. It opens the existing weather sheet, which already shows the 5 days. This removes D1 and D2. Today's humidity (74 %) must be in the sheet first; E5 does not list it there, so check before removing the tile.
- **Add buttons (rows 20, 21, 26).** They become the add row from P3.
- **Free cut rows (rows 25, 27–30).** They become compact two-line rows as in the «Κοπή σήμερα» sheet: crop · field, then last cut · crates. The repeated «ελεύθερη» chip goes, because the heading already says «Χωρίς αναμονή» (D4). The right edge then shows only a chevron, so a «+» can never cover a status there.
- **Held fold (row 31 and its 6 cards of 102 px each).** It becomes one count row, which opens the existing «Κοπή σήμερα» sheet. This removes the duplicate list (D5).
- **«Τι έγινε σήμερα» (rows 40–45).** The P7 clean-up: row 44 goes (D7) and the count in row 45 is fixed (B5).
- **Register (row 19).** It becomes a row with a chevron at the bottom of the page, using string 7.

## What is in the first 755 px

| Item | Now | A | B, morning | B, afternoon | C |
|---|---|---|---|---|---|
| Re-entry Πευκάκια | yes | yes | yes | yes | yes |
| Unknown wait Ράχη + «Δείτε γιατί» | yes | yes | yes | yes | yes |
| Unknown wait Ανατολικό | no | yes | yes | yes | yes |
| Held count | no | yes | yes | yes | yes |
| Free count + caveat | yes | yes | yes | yes | yes |
| First free cut row | yes | partly | no | no | no |
| Crate gap total | no | yes | yes | yes | yes |
| Per-crop gaps | no | no | yes (chips) | no | yes (meta line) |
| First overdue job | no | yes (meta line) | yes (meta line) | no | yes (meta line) |
| Today's weather | tiles + 5 days | row | row | row | row |
| Add row | pair + floating «+» | yes | dock | yes | dock (Demo) / in page (real farm) |
| Register gaps | yes | no (bottom) | no | no | no |

## Design A — «Τι θέλει εμένα τώρα» (one priority list)

**Blocks, in order:**
1. App bar, ribbon, subtitle.
2. **Attention card.** One grouped list. A row appears only when it is not empty, in this fixed order of categories (not a computed score):
   - (a) every field under re-entry;
   - (b) each unknown wait, by planting: at most 3, then «+N ›»;
   - (c) the held count;
   - (d) «Για σήμερα/αύριο λείπουν N κλούβες ›»;
   - (e) «N δουλειές καθυστερούν ›», with the first job as its second line; this opens the jobs sheet.
3. Weather row.
4. Add row.
5. «Για κοπή σήμερα» with the caveat and the compact free rows.
6. Δουλειές: today's jobs, «+ Ανάθεση ψεκασμού», «Αύριο 2 · Αργότερα 2 ›».
7. Τι έγινε σήμερα.
8. Register row, Όλο το ιστορικό.

**What changes (inventory rows):**
- 16 → (a).
- 17–18, plus the unknown waits from fold 31 → (b).
- 31 → (c).
- 33 → (d); it was at y 1138.
- 36–38 → (e). The overdue cards move into the jobs sheet, so they are shown once (D7).
- 7–15 → weather row.
- 20, 21, 26 → add row.
- 22–24 stay at first glance.
- 25, 27–30 → compact rows.
- 19 → bottom.
- 44 removed; 45 fixed.

**First 755 px:**
- App bar 0–52, ribbon 52–88, subtitle 96–116.
- Card 124–513: re-entry 140–207; Ρόκα · Ράχη 207–263; Πράσο · Ανατολικό 263–319; held 319–375; gap 375–431; late jobs 431–497.
- Weather 521–577.
- Add row 589–661.
- Cut heading and caveat 673–730.
- The dock is hidden.

**Looks:** one white card of grouped rows, each with an icon and a word:
- re-entry: blocked fill and a lock;
- unknown: dashed border and «?»;
- held: hourglass;
- gap and late jobs: warn colour and a clock.

**Page height:** about 1,750 px.

**Trade-offs:**
- **For:**
  - One scan answers "what needs me".
  - On a calm day the card shrinks and the cut list moves up.
- **Against:**
  - The length changes every day, so nothing has a fixed place.
  - Red safety rows and amber work rows sit in one list, so red can look like "just another row".
  - Many rows can cause alarm fatigue.
  - When the list is empty, that must not read as "safe". It needs a factual line, for example «Από όσα γράψατε: καμία επανείσοδος, καμία άγνωστη αναμονή, καμία καθυστέρηση.» (**NC**).

```
  y  +---------------------------------------+
   0 | Σήμερα                     [bell][sh] |
  52 | (i) Επίδειξη – φανταστικά στοιχεία    |
  96 | Αλώνι · Παρ 20 Νοε · Κτήμα επίδειξης  |
 124 | +-----------------------------------+ |
 140 | |#[L] Πευκάκια: μην μπείτε πριν από#| |
     | |#    Σάβ 21 Νοε, 09:00            #| |
 207 | |[?] Ρόκα · Ράχη: άγνωστη αναμονή >| |
 263 | |[?] Πράσο · Ανατολικό: άγνωστη αν>| |
 319 | |[H] 4 σε αναμονή                 >| |
 375 | |[!] Για αύριο λείπουν 48 κλούβες >| |
 431 | |[!] 2 δουλειές καθυστερούν       >| |
     | |    Πράσο · Ανατολικό · Ελένη     | |
 513 | +-----------------------------------+ |
 521 | [w] 3–17 °C · ριπές 14 · 0 mm       > |
 589 | [Καταγραφή  ][Καταγραφή   ][ + ]      |
     | [ψεκασμού   ][συγκομιδής  ][   ]      |
 673 | Για κοπή σήμερα         5 φυτεύσεις > |
     | Χωρίς αναμονή. Αν είναι ώριμες, δεν τ.|
 738 | Μαϊντανός · Λάκκα (under the tab bar) |
 755 |=======================================|
     | Σήμερα  Φυτά  Χωράφια Παραγγελίες Άλλα|
 812 +---------------------------------------+
```

## Design B — «Πρωί / απόγευμα» (time of day)

B reuses the 12:00 switch that the loads board already has; it adds no new time rule.

**Morning (before 12:00), blocks in order:**
1. App bar, ribbon, subtitle.
2. **Συνθήκες card:**
   - re-entry rows;
   - unknown waits (at most 3);
   - one two-line row «5 χωρίς αναμονή · 4 σε αναμονή ›» with the caveat below;
   - the weather row.
3. **«Σήμερα φεύγουν» card:** «Για σήμερα λείπουν 48 κλούβες ›» and chips for the 3 biggest shortfalls, plus «+2». A chip opens the existing crop sheet with «Φορτώθηκε», which makes O8 3 taps.
4. «2 δουλειές καθυστερούν ›», with the first job as its second line. Then the Δουλειές block.
5. Add row: at first it is off screen, so the dock shows.
6. Free cut rows.
7. «Τι έγινε σήμερα» as one line; register; history.

**Afternoon (from 12:00), blocks in order:**
1. The same Συνθήκες card.
2. Add row, at the top.
3. «Για αύριο λείπουν 48 κλούβες ›».
4. «Τι έγινε σήμερα». «Σήμερα δεν έχει γραφτεί καμία κοπή…» doubles as a reminder to record.
5. Δουλειές, with tomorrow's jobs and «+ Ανάθεση ψεκασμού» first.
6. Free cut rows; register; history.

**What changes (inventory rows):**
- 16–18 and 31 → Συνθήκες.
- 7–15 → weather row inside Συνθήκες.
- 33 → the «φεύγουν» card in the morning, a row in the afternoon; the per-crop chips come from the loads sheet (E1).
- 34–39 → morning: high; afternoon: after the loads.
- 40–45 → morning: bottom; afternoon: high.
- 20, 21, 26 → morning: dock; afternoon: top row.
- 19 → bottom.

**First 755 px, morning (07:00):**
- App bar, ribbon, subtitle 0–116.
- Συνθήκες 124–457: re-entry 140–207, unknown waits 207–319, counts 319–385, weather 385–441.
- Loads card 465–597.
- Late jobs 605–671.
- Dock 699–755.

**First 755 px, afternoon (12:30):**
- Συνθήκες 124–457.
- Add row 469–541.
- Gap row 549–605.
- Τι έγινε σήμερα 617–755.

**Looks:** the Συνθήκες card as today, but compact. The loads card has warn chips (44 px). Everything else uses today's components.

**Trade-offs:**
- **For:**
  - It follows the two halves of the day: dispatch in the morning, recording in the afternoon.
  - O8 drops to 3 taps.
- **Against:**
  - The page reorders itself at 12:00, so something looked at at 11:55 moves at 12:05.
  - The 12:00 rule is the board's, not necessarily Bora's (question 1).
  - Two layouts mean twice the e2e tests and twice the first-screen contract.
  - In the afternoon, tomorrow's per-crop gaps are one tap away.

```
  y  +---------------------------------------+
   0 | Σήμερα                     [bell][sh] |
  52 | (i) Επίδειξη – φανταστικά στοιχεία    |
  96 | Αλώνι · Παρ 20 Νοε · Κτήμα επίδειξης  |
 124 | +-Συνθήκες--------------------------+ |
 140 | |#[L] Πευκάκια: μην μπείτε πριν από#| |
     | |#    Σάβ 21 Νοε, 09:00            #| |
 207 | |[?] Ρόκα · Ράχη: άγν. αναμ. γιατί>| |
 263 | |[?] Πράσο · Ανατολικό: άγν. αναμ.>| |
 319 | |[H] 5 χωρίς αναμονή · 4 σε αναμονή>| |
     | |    Αν είναι ώριμες, δεν το ξέρουμε| |
 385 | |[w] 3–17 °C · ριπές 14 · 0 mm    >| |
 465 | +-Σήμερα φεύγουν--------------------+ |
 481 | |[!] Για σήμερα λείπουν 48 κλούβες>| |
 537 | |(Σπανάκι 20)(Μαϊντανός 14)(Ρόκα..)| |
 605 | [!] 2 δουλειές καθυστερούν          > |
     |     Πράσο · Ανατολικό · Ελένη         |
 699 |[Καταγρ. ψεκασμού][Καταγρ. συγκομ.][+] |
 755 |=======================================|
     | Σήμερα  Φυτά  Χωράφια Παραγγελίες Άλλα|
 812 +---------------------------------------+
  afternoon (12:30), below the same Συνθήκες card (124–457):
 469 | [Καταγραφή ψεκασμού][Καταγρ. συγκ.][+]|
 549 | [!] Για αύριο λείπουν 48 κλούβες    > |
 617 | Τι έγινε σήμερα                       |
     | Σήμερα δεν έχει γραφτεί καμία κοπή. … |
     | Σήμερα έγινε 1 δουλειά: Ψεκασμός στο …|
```

## Design C — «Τρεις σταθερές ζώνες» (Συνθήκες · Παραγγελίες · Δουλειές) — recommended

**Blocks, in order:**
1. App bar, ribbon, subtitle.
2. **Zone 1 «Συνθήκες»:**
   - the weather row;
   - re-entry rows, never capped;
   - unknown waits, at most 3;
   - «5 χωρίς αναμονή · 4 σε αναμονή ›» with the caveat.
3. **Zone 2 «Παραγγελίες»:** a big number «48», then «κλούβες λείπουν για αύριο ›», then «Σπανάκι 20 · Μαϊντανός 14 · +3».
4. **Zone 3 «Δουλειές»:** a big number «2», then «καθυστερούν · αύριο 2 ›», then «Πράσο · Ανατολικό · Ελένη».
5. Add row.
6. Free cut rows.
7. «+ Ανάθεση ψεκασμού» and today's job cards.
8. Τι έγινε σήμερα; register; history.

The three zones are **always shown**, each with an honest empty line:
- Zone 1: «Από όσα γράψατε, δεν τρέχει επανείσοδος ούτε άγνωστη αναμονή» (**NC**; never «ασφαλές»).
- Zone 2: the existing «Για αύριο οι παραγγελίες καλύπτονται».
- Zone 3: «Καμία δουλειά δεν καθυστερεί» (**NC**).

**What changes (inventory rows):**
- 6–18, 22 and 31 → zone 1.
- 33, plus crop names from the loads sheet → zone 2.
- 35–39 → zone 3; the cards move to the jobs sheet, which removes D7.
- 20, 21, 26 → add row or dock.
- 23–30 → compact list below.
- 19 → bottom.
- 40–45 → below, cleaned up.

**First 755 px (Demo):**
- App bar, ribbon, subtitle 0–116.
- Zone 1 124–469: weather 156–212, re-entry 212–279, unknown waits 279–391, counts 391–457.
- Zone 2 477–587.
- Zone 3 595–≈705; its content ends at 693.
- The add row starts at ≈717, so in the Demo the dock shows at 699–755. On a real farm the in-page add row fits at ≈673–745 and the dock stays hidden.

**Looks:** three white cards, each with a short title line and grouped rows. Zones 2 and 3 lead with a big number in stat-tile style (34/40, tabular), and the label always stays next to it. Status rows use icon, word and shape.

**Page height:** about 1,775 px.

**Trade-offs:**
- **For:**
  - Every place is fixed, so Bora builds a habit and can glance at it in sun.
  - The zones map one to one onto his three asks.
  - An empty zone states a fact instead of disappearing.
- **Against:**
  - The zones take about 580 px even on a calm day.
  - A big number could be read without its label.
  - In the Demo, the add row sits under the dock.
  - The first free cut row is a scroll away; the count and the caveat stay at first glance.
  - The empty-zone sentences need careful wording.

```
  y  +---------------------------------------+
   0 | Σήμερα                     [bell][sh] |
  52 | (i) Επίδειξη – φανταστικά στοιχεία    |
  96 | Αλώνι · Παρ 20 Νοε · Κτήμα επίδειξης  |
 124 | +-Συνθήκες--------------------------+ |
 156 | |[w] 3–17 °C · ριπές 14 · 0 mm    >| |
 212 | |#[L] Πευκάκια: μην μπείτε πριν από#| |
     | |#    Σάβ 21 Νοε, 09:00            #| |
 279 | |[?] Ρόκα · Ράχη: άγνωστη αναμ.   >| |
 335 | |[?] Πράσο · Ανατολικό: άγνωστη αν>| |
 391 | |[H] 5 χωρίς αναμονή · 4 σε αναμονή>| |
     | |    Αν είναι ώριμες, δεν το ξέρουμε| |
 477 | +-Παραγγελίες-----------------------+ |
     | | 48  κλούβες λείπουν για αύριο   >| |
     | |     Σπανάκι 20 · Μαϊντανός 14 · +3| |
 595 | +-Δουλειές--------------------------+ |
     | |  2  καθυστερούν · αύριο 2       >| |
     | |     Πράσο · Ανατολικό · Ελένη    | |
 699 |[Καταγρ. ψεκασμού][Καταγρ. συγκομ.][+] |
 755 |=======================================|
     | Σήμερα  Φυτά  Χωράφια Παραγγελίες Άλλα|
 812 +---------------------------------------+
```

**Why C over A and B:**
- Bora asked for three things at first glance. C gives each a fixed place.
- A and C both put the same three groups of facts at first glance. C keeps them in fixed places, which matters more to someone reading one-handed in sun.
- B moves the page around at 12:00, before we know whether 12:00 matches his day.

**Suggested test:** build A and C as previews (PLAN §7 rule 8). Run the timed three-question session from P1 on his iPhone, and keep B unless question 1 shows a real morning/afternoon split.