# Meeting input 1: the farmer advocate (Bora + 5–10 pilot growers)

Date 2026-11-30. Repo `main` 7db392a (#784). Read-only; nothing in the repo was changed.
Method: `vite build` + `vite preview` (port 4401). Playwright Chromium 1243, 375×812, `locale el-GR`, `Europe/Athens`, touch. Demo loaded via Άλλα → Ρυθμίσεις και σύνδεση → «Επίδειξη: πλήρης σεζόν (90 ημέρες)». I walked the onboarding, Σήμερα, a full spray record, the harvest form, Παραγγελίες (Διαθέσιμες κλούβες), Πελάτες, Ταμείο (+ Έσοδο form), Αρχείο ψεκασμών, Εργάτες, Εβδομαδιαία αναφορά, Αποθήκη, Ρυθμίσεις, the worker view, a crop page (Άνηθος) and a parcel page (Πευκάκια).
Limits: Chromium, not iPhone WebKit. No sign-in or sync (the local build has no backend). All Demo data is fictional. `tsc` failed in this clone (env typing errors) but `vite build` passed. Text and screenshots: `scratchpad/meeting/walk/*.txt|png`.
Queue ids refer to `takimlar/aloni-gelistirme/durum.json` (110 in `sirada`). I do not propose items that are already queued again; I cite them.

## 1. Bora's week in the Demo (what actually happened)

| Moment | What I did | What the app showed |
|---|---|---|
| 05:00 morning check | opened Σήμερα | 4,256 px page (5.2 screens). Top card «Το πιο σημαντικό σήμερα: Άγνωστη αναμονή · Ράχη». Tomorrow's shortages (Σπανάκι λείπουν 20, Μαϊντανός 14, Ρόκα 10½) only appear after Εργασίες and Καιρός, near the bottom. |
| Who cuts what | Κοπή σήμερα block | «5 από 11 μπλοκαρισμένες»: the blocked rows come first. The free ones are folded into «6 φυτεύσεις ελεύθερες για κοπή (πατήστε)». No crates per field. |
| Spraying | Νέος ψεκασμός → Σπανάκι · Μεγάλος Κάμπος + Αζοξυστροβίνη → «Ίδια με την ετικέτα» → save | The label card shows PHI 14 d and REI 24 h. **No word that this was the last spinach free to cut, with 20 crates ordered for tomorrow.** After saving, Αύριο φεύγουν Σπανάκι reads «Έτοιμες φυτεύσεις: 0». |
| Spraying a mixed field | tried to add Κόλιανδρο to the same entry | Other crops are disabled: «Μία καλλιέργεια ανά καταχώριση.» |
| Orders | Άλλα → Παραγγελίες | The screen title is «Διαθέσιμες κλούβες». Orders come from «Φόρτωση αντιγράφου Κλούβες» (.json file). The line «Αυτή την εβδομάδα: 40 κλούβες · προηγούμενη: 149» compares Monday alone with a full week. |
| Customers | Άλλα → Πελάτες | Every customer row says «Αυτή την εβδομάδα: —», while the dispatch board lists 10½ crates for Πελάτης Α today. «Αντιστοίχιση (5) ›» is still open. |
| Money | Ταμείο | Lump sums («560,00 € · Πωλήσεις»). No customer, no crates, no thousands dot («1025,35 €»). |
| Register | Αρχείο ψεκασμών | «9 εγγραφές χρειάζονται συμπλήρωση», each listing «αριθμός έγκρισης», «κωδικός ΟΣΔΕ», … one record at a time. My new spray made it 10. |
| Workers | Άλλα → Προβολή εργάτη | 3,282 px. No «don't enter Πευκάκια» line. The job card leads with «Bacillus thuringiensis υποεί-δος kurstaki WG» and «Δόση: 0,1 kg/στρ.», but gives no amount for the tank. |
| Friday review | Εβδομαδιαία αναφορά | «Ολοκληρωμένες εργασίες»: 4 lines read «— άγνωστο · 29 Νοε, 09:00»…, and they duplicate the 4 sprays listed above them. |
| Agronomist | Ρυθμίσεις → Κανόνες | All 16 rules read «Χωρίς έγκριση γεωπόνου». There is nothing to hand him to sign. |
| Accountant | Ταμείο → «CSV για τον λογιστή» | Exists. |
| Backup | Ρυθμίσεις | «Μόνο σε αυτό το τηλέφωνο · τελευταίο αντίγραφο: ποτέ». |

## 2. The 15 harshest criticisms (voice, then fact)

1. **"At five in the morning it tells me about a missing label at Ράχη. I need to know what to cut and for whom."** The urgent card puts a data gap first. The cut/order answer is split between «Κοπή σήμερα» (blocked first) and «Αύριο φεύγουν», 2–3 screens lower. (Queued: dv-6…dv-10, ar-1a. Not queued: what ranks as «most important».)
2. **"It let me spray the only spinach I can cut, with 20 crates going out tomorrow, and said nothing."** The spray form knows the signed PHI and the orders, but never puts them side by side before saving (walk w5).
3. **"One field, one tank, three crops, and I have to type it three times."** «Μία καλλιέργεια ανά καταχώριση» (SprayForm.tsx:114). Labels are per crop, so separate records are right, but re-entering worker, time and product each time is not.
4. **"It says my dill is 'ready to cut'. I sowed it a month ago."** In the Φυτά list «Έτοιμο για κοπή» means «no PHI wait», not «mature» (the Άνηθος page itself says «Σε ανάπτυξη»). (Queued ev-42 → dv-21.)
5. **"Spray window, frost, mildew: the things you sold me are all switched off."** All 16 rules are unsigned (safety rule 3, correct). But nothing helps Bora get them signed: there is no sheet to take to the agronomist.
6. **"Before it helps, I have to type every product label for every crop and get each one signed."** A missing signed label = «άγνωστη αναμονή» = not free to cut. On a real farm, day one shows nothing free and no list of which product × crop rows are missing.
7. **"Ten records to complete, and it repeats the same missing number ten times."** The register groups by record. The real fixes are per product (αριθμός έγκρισης) and per parcel (κωδικός ΟΣΔΕ): a handful of edits would clear them all.
8. **"My orders live in Κλούβες. Here I load a file, and then the customer screen says nobody ordered."** It is a daily file round trip («Φόρτωση αντιγράφου»). Πελάτες shows «—» for customers who appear on today's dispatch board (imported clients not matched, «Αντιστοίχιση (5)»). (Question already open: ar-6a.)
9. **"40 this week against 149 last week: have my customers left me?"** Orders.tsx:50–53 compares the current week to date with the whole previous week. On a Monday that always looks like a collapse.
10. **"Where is the hourly wind? I spray by the gust at 7 versus 9."** The weather sheet's hourly part is Demo-only «Ενδεικτικές ώρες». For a real farm it reads `ui.weather.hourly.why`: «the server keeps daily values only here», although the server stores hourly wind and gust (`supabase/functions/_shared/openmeteo.ts` HOURLY; table `weather_hourly`).
11. **"The weekly report lists four jobs called 'unknown'."** WeeklyReport.tsx:123 names a done job by `r.parcel_id`. Spray jobs reach the parcel through `job_plantings`, so each shows «— άγνωστο», and the same sprays already appear in «Ψεκασμοί».
12. **"My workers' screen doesn't say 'stay out of Πευκάκια until 09:00 tomorrow'."** The owner's Σήμερα has the REI line (ev-24). The worker view has none. It is planned only inside dv-22 (a big design slice that waits for Bora's preview).
13. **"The worker reads 0,1 kg/στρ. How much goes in the tank?"** The owner's form shows «Ένδειξη: 11,6 στρ. × 0,1 l = 1,16 l». The worker card does not, and its first line is a Latin product name broken by a hyphen.
14. **"Last backup: never. If my phone dies, the season is gone, and so is my legal register."** The data lives only on the phone. The app never calls `navigator.storage.persist()` (grep: none; research2 B2) and has no backup-age reminder (research #14). Neither is queued.
15. **"Ταμείο doesn't know who owes me for which crates."** Sales are lump sums with no customer. The credit terms wait on Bora's glossary (bekleyen_kararlar). (Queued: ar-5a/5b, ev-49, ev-43/dt-3.)

Also seen (small): the Σήμερα tile reads «Κλούβες 7 ημ. 77 … ανά ημέρα», but 77 is the 7-day total (the weekly report gives 46+12+19 = 77). The parcel header «Κοπή από 14 Δεκ» covers the whole of Πευκάκια although Κόλιανδρο there is free (ev-42/dv-20). The onboarding uses «σου», the app uses «σας» (dt-2). The «Έτοιμο και χωρίς σήμα» toast covers the Demo strip.

## 3. What would make them stop, and what would make them recommend it

**Stop:** (a) losing records once: phone-only data, «αντίγραφο: ποτέ», iOS eviction; (b) typing the same thing twice: Κλούβες + Παραγγελίες + Ταμείο, or three crops in one tank; (c) day one shows only «άγνωστο» because labels are not typed and signed; (d) a morning screen that needs scrolling and puts data chores ahead of the crates; (e) one silent sync or save failure (research2 A1/A2).
**Recommend:** (a) the inspector or buyer asks and the register prints complete, in Greek, in one tap, ready for 1 Jan 2027; (b) the morning crate list that never offers a field still under PHI (QA P0-2 holds); (c) the app stops me spraying the field I must cut tomorrow; (d) a WhatsApp statement per customer that settles «who owes what» (ar-5); (e) it works with no signal (it does: «Έτοιμο και χωρίς σήμα»).

## 4. Proposals

Class: **hata** = bug · **özellik** = feature · **tasarım** = design-plan screen, needs Bora's preview · **Bora kararı** = SQL / money / customers / label values / new Greek terms.

| # | Problem | Evidence | Smallest change | Queued? | Class |
|---|---|---|---|---|---|
| F1 | Weekly report: done jobs read «— άγνωστο» and repeat the sprays | WeeklyReport.tsx:81–123; walk `m-open-weekly-report.txt` | Name a done job by kind + crop + parcel (through `job_plantings`), or leave out jobs that are already listed as sprays/harvests. Red test with the season Demo. | no | hata |
| F2 | «Αυτή την εβδομάδα vs προηγούμενη» compares a partial week with a full one | Orders.tsx:50–53, Παραγγελίες | Compare like with like: last week counted only up to the same weekday as today. Existing keys only; a test pinned to a Monday. | no | hata |
| F3 | Πελάτες shows «—» for customers who have orders on the dispatch board | Customers.tsx:41–53, `weekCratesByClient`; Demo «Αντιστοίχιση (5)» | Demo: ship the 6 Demo clients already matched. Real farm: an unmatched customer row says «δεν έχει αντιστοιχιστεί ›» (needs a glossary term) instead of «—». | no (ar-6a is a different question) | hata + Bora kararı (term) |
| F4 | «77 … ανά ημέρα» is a 7-day total | Σήμερα tile `today-cut7-big`; weekly report 77 | Caption «σύνολο 7 ημερών» (already in PLAN §3). Fold into the next Σήμερα slice. | dv-16 / ev-22 (design) | tasarım |
| F5 | Spray form is silent about tomorrow's orders on that planting | walk w5; SprayForm label card | Before «Καταγραφή ψεκασμού», one line using only the signed PHI and the stored orders: «Παραγγελίες για Σπανάκι: αύριο 20 · με αυτό το προϊόν κοπή από 14 Δεκ». Plain information: it does not block and adds no buffer and no [SET] value. Unknown PHI → «άγνωστο». | no (ev-36 is the engine trigger with a [SET] buffer, Bora) | özellik |
| F6 | Three crops in one tank = three full forms | «Μία καλλιέργεια ανά καταχώριση» | After saving, a button «Ίδιο μείγμα σε άλλη καλλιέργεια» reopens the form with worker, start/end time and product kept. Each crop still checks its own signed label; the dose is never carried over. | no (spray-save-mix covers another product, not another crop) | özellik |
| F7 | Register fill-in listed per record, not per cause | Αρχείο ψεκασμών, 9 records × 4 lines | Group by cause: «Προϊόντα χωρίς αριθμό έγκρισης: 4 → διορθώνει N εγγραφές ›», «Χωράφια χωρίς ΟΣΔΕ: 5 ›». One tap to the product or parcel edit. The per-record list stays below. | builds on ar-2a (done) | özellik |
| F8 | Nothing to give the agronomist, so the rules never get signed | Ρυθμίσεις: 16 × «Χωρίς έγκριση γεωπόνου» | A printable, Greek «Φύλλο για τον γεωπόνο»: every [SET] threshold from RULES.md with an empty box, plus every product × crop pair in use with no signed label row (empty fields). The app fills in no values. Bora takes it to the agronomist. | no (research #18 sign-off screen is later) | Bora kararı (wording, agronomist process) |
| F9 | Day one on a real farm: everything «άγνωστο», no idea why | onboarding list has only 3 steps; labels drive «free to cut» | Extend the «Ξεκινήστε από εδώ» list with live counts: χωράφια · φυτεύσεις · προϊόντα · «ζεύγη προϊόν × καλλιέργεια χωρίς υπογεγραμμένη ετικέτα: N ›». | no | özellik (+ terms → Bora kararı) |
| F10 | Data can vanish (no persist, backup «ποτέ») | Ρυθμίσεις; research2 B1–B4; grep `storage.persist` = 0 | Call `navigator.storage.persist()` after the first real record and show the result in Ρυθμίσεις. Σήμερα line when the last backup is older than N days and real records exist; Bora picks N. | no | özellik (N → Bora kararı) |
| F11 | Worker screen has no re-entry warning | worker view walk; owner has ev-24 | Lift only the REI block (signed labels; unknown = «άγνωστο») out of dv-22 into its own small safety slice, with a red test that a worker sees «Επανείσοδος» for Πευκάκια. Layout unchanged. | inside dv-22 | özellik (safety); preview only if the layout changes |
| F12 | Worker card gives no tank amount and leads with a Latin name | worker job card | Show the owner's existing «Ένδειξη: στρ. × δόση = …» line (signed dose, recorded area, no rounding) on the card. Put crop · field first, product second (as ev-26 did for free jobs). | partly dv-22 / dt-10 | özellik + tasarım |
| F13 | Hourly wind/gust not on the phone | WeatherSheet.tsx:67–69; openmeteo.ts HOURLY; `weather_hourly` | A read path for today's and tomorrow's hourly rows (wind, gust, rain, RH), shown as a table: no window, no colour, no verdict. | no | Bora kararı (SQL read/RLS) |
| F14 | Urgent card ranks a data gap above the crates | Σήμερα top | Decide the order of «Το πιο σημαντικό σήμερα»: REI today → shortages for today's and tomorrow's loads → unknown waits. Show it as a preview with dv-7. | dv-7 scope | tasarım |
| F15 | Sales without customer or crates | Ταμείο | Already covered: ar-5a/5b, ev-49 (prefill from an order), ev-43 + dt-3 (1.250,50 and thousands dot). Push ev-43 forward: a farmer cannot type «1.250,50» today. | ev-43, ev-49, ar-5a/5b | — |

## 5. Criteria nobody has considered yet (farmer side)

1. **Empty crates on loan.** Crate sellers lend κλούβες to buyers and lose money when they don't come back. There is no «κλούβες στον πελάτη» count. Bora kararı: does he use his own crates?
2. **Damage claims (ΕΛΓΑ).** Hail, frost or flood needs a dated record per parcel and crop with area and photos, made quickly. Observation + photo exist, but there is no claim packet. Claim deadlines and forms **not verified**: ask Bora's accountant or the agronomist before building.
3. **Sprayer and sprayer-operator records.** Dir. 2009/128/EC requires inspected application equipment (Art. 8) and trained professional users (Art. 5). The spray form records neither the sprayer nor the operator's certificate (farmer review 1 asked for «pülverizatör»). The Greek implementation details are **not verified**. Operator data is personal data (rule 5): Bora kararı.
4. **Purchase invoices and empty pesticide containers.** Inspectors may ask for these. Stock lots exist, but there is no invoice photo per lot and no disposal note. The Greek collection scheme is **not verified**.
5. **Buyer rejections and returns.** Crates sent back or refused change both the money and the next order. There is no record of them.
6. **Partial-period comparisons everywhere.** F2 is one case. Every «this week / month / year» figure should compare like with like (Ταμείο months, 7/28-day tiles).
7. **The agronomist's time is the bottleneck.** The value of rules 1–3 depends on one person signing. Measure «label rows signed / needed» as a product KPI.
8. **Pilot growers have no Κλούβες app.** For them, orders exist only if typed in Πελάτες. ar-6a's answer decides pilot readiness, not only Bora's flow.
9. **Pilot terms.** Who pays, «your data leaves with you» (research2 A9/D8), and one exported file per farm. Bora kararı before the first pilot install.
10. **1 Jan 2027 is both the legal start and a year rollover** (research2 A5/C9). Run the register, the season calendar and «this year» tiles with the clock at 31 Dec 2026 23:59 → 1 Jan 2027.

## 6. Top 5 for the meeting

1. F5 + F6: the spray form must show tomorrow's orders for that planting and let one tank cover several crops. This is the farmer's own «screens contradict each other» complaint from review 1, still open.
2. F10: persist storage + a backup-age line. One data loss ends the pilot. Not queued.
3. F1, F2, F3: three plain bugs a farmer sees in week one (weekly report «άγνωστο», Monday-vs-week drop, Πελάτες «—»).
4. F8 + F9: an agronomist sheet and setup counts. Without signed labels and rules the real farm shows nothing free to cut and no advice.
5. F11: pull the worker re-entry warning out of dv-22 as its own safety slice.
