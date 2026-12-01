# Scenarios: measured UI paths

Every path below was EXECUTED by a Playwright script (scripts/scenarios.cjs with scripts/run.cjs) on the built app, season Demo, el, Chromium, 375×812 @1x, one fresh browser context per scenario. Simulated clock 2026-11-20T10:30:00Z (Fri 20 Nov, 12:30 Athens) unless the row says 07:00 (2026-11-20T05:00:00Z). Owner scenarios start on Σήμερα scrolled to the top; worker scenarios start on the worker screen (Άλλα → «Προβολή εργάτη (επίδειξη)», worker Νίκος, privacy card «Τα δεδομένα σας» already acknowledged).

## How things were counted

- **Taps**: every click the user makes, including the tap that focuses a text field. A native date/time picker counts as 2 taps (open + done) and 1 choice; the wheel spinning is not modelled (pickers used: W1 only).
- **Choices**: a tap that picks one option among several shown together (planting/crop/product/worker/destination chips, a list row such as a client or parcel, a day toggle, an hour row). Navigation taps (tabs, open/close, save) are not choices.
- **Characters**: characters typed into text fields.
- **Scrolls**: before each action the script checks whether the target is fully visible (inside its scroll container and not under the fixed tab bar or the sticky title bar); if not, it scrolls the container by the smallest amount that shows it (plus 8 px) and records the scroll. Reading steps («read») scroll the same way, so «see every row» costs what a reader would scroll. One scroll = one such movement; px = total distance.
- **Wall time**: automation time from the first step to the end of the last user step, with a fixed 250–1200 ms settle wait after each step (mostly 350–450 ms). It measures the script, not a human. Verification waits after the last step (e.g. W1's 10 s undo window) are excluded.
- **KLM estimate (an ESTIMATE, not measured human time)**: taps × 1.1 s (tap incl. pointing) + choices × 1.35 s (mental preparation per decision/choice) + characters × 0.28 s + scrolled px ÷ 812 × 1.0 s (one screen height = 1 s). Reading time is not modelled.

## Summary

| ID | Scenario | Clock | Completed | Taps | Chars | Choices | Scrolls (px) | Screens/sheets visited | Wall (ms) | KLM est. (s) |
|---|---|---|---|---|---|---|---|---|---|---|
| O1-A | Is anything dangerous today? (REI, PHI, spray window) - route: Σήμερα top block + the «Κοπή σήμερα» sheet | 12:30 | partly | 1 | 0 | 0 | 5 (403) | 2 | 1923 | 1.6 |
| O1-B | Is anything dangerous today? - route: Σήμερα top block + the «σε αναμονή» fold on Σήμερα | 12:30 | partly | 1 | 0 | 0 | 4 (618) | 1 | 1669 | 1.9 |
| O2 | Which orders for today/tomorrow cannot be covered, by how many crates, per client | 12:30 | partly | 2 | 0 | 1 | 12 (1798) | 2 | 5028 | 5.8 |
| O3-A | Can I cut Σπανάκι in Πευκάκια (PHI hold) / Σπανάκι in Μεγάλος Κάμπος (free) today? - route: «Κοπή σήμερα» sheet | 12:30 | yes | 1 | 0 | 0 | 1 (10) | 2 | 804 | 1.1 |
| O3-B | Same question - route: rows on Σήμερα (free row in the list, held row inside the fold) | 12:30 | yes | 1 | 0 | 0 | 2 (355) | 1 | 1046 | 1.5 |
| O4 | Record a harvest: 12 crates of Σπανάκι from Μεγάλος Κάμπος, cut by Νίκος, to the store | 12:30 | yes | 6 | 2 | 3 | 1 (364) | 3 | 4067 | 11.7 |
| O5 | Create a job for tomorrow (weeding Λάκκα) and assign it to Νίκος | 12:30 | no | 1 | 0 | 0 | 1 (520) | 2 | 1230 | 1.7 |
| O5-note | Closest substitute for O5: a note for tomorrow «Βοτάνισμα Λάκκα - Νίκος» in the «Εργασίες» sheet | 12:30 | partly | 3 | 23 | 0 | 3 (2117) | 2 | 2961 | 12.3 |
| O5-spray | Plan a SPRAY job for tomorrow for Νίκος via «+» → «Εργασία για αύριο» (dose left empty: never typed) | 12:30 | no | 6 | 0 | 3 | 2 (368) | 3 | 4434 | 11.1 |
| O6 | Fill a spray record up to the point where it could be saved (Σπανάκι · Μεγάλος Κάμπος, Υδροξείδιο του χαλκού 35% WG, Νίκος) | 12:30 | yes (save not pressed) | 7 | 0 | 5 | 5 (909) | 2 | 5227 | 15.6 |
| O6-unsigned | Spray record with a product whose label use for the crop is NOT signed (Ρόκα · Ράχη + Δελταμεθρίνη 2,5% EC) | 12:30 | stopped | 3 | 0 | 2 | 2 (499) | 2 | 2490 | 6.6 |
| O6-incomplete | Spray record with a product whose label data is incomplete (Πράσο · Ανατολικό + Σπινοσάντ 48% SC) | 12:30 | stopped | 3 | 0 | 2 | 2 (561) | 2 | 2493 | 6.7 |
| O7 | Add an order: a client wants 10 crates of spinach tomorrow (Πελάτης Α) | 12:30 | yes | 6 | 2 | 2 | 2 (2214) | 4 | 5213 | 12.6 |
| O8 | What leaves TODAY for each client, is it ready, and mark one load as loaded (clock 07:00, before the 12:00 switch) | 07:00 | partly | 4 | 0 | 1 | 8 (1658) | 4 | 5967 | 7.8 |
| O8-noon | Same at 12:30: what leaves TODAY per client, and can today's load be marked? | 12:30 | partly | 2 | 0 | 1 | 8 (1658) | 3 | 4467 | 5.6 |
| O9 | How many crates of each crop are in store now, and how old | 12:30 | yes | 1 | 0 | 0 | 4 (1711) | 2 | 2330 | 3.2 |
| O10 | What was sprayed on parcel Πευκάκια in the last 30 days | 12:30 | yes | 2 | 0 | 1 | 4 (984) | 3 | 3429 | 4.8 |
| O11 | Can I spray this afternoon? (wind / gust / rain, what the app shows) | 12:30 | yes (information only) | 3 | 0 | 2 | 2 (643) | 2 | 2755 | 6.8 |
| W1 | Worker (Νίκος): see own jobs today and mark one done | 12:30 | yes | 4 | 0 | 1 | 3 (1487) | 1 | 2667 | 7.6 |
| W2 | Worker (Νίκος): record a harvest of 12 crates of Σπανάκι (Μεγάλος Κάμπος) to the store | 12:30 | yes | 7 | 0 | 2 | 3 (1076) | 2 | 5121 | 11.7 |
| W3 | Worker: is parcel Πευκάκια safe to enter? and Λάκκα? | 12:30 | yes | 0 | 0 | 0 | 0 (0) | 1 | 36 | 0 |

KLM breakdown per scenario (taps / choices / typing / scrolling, seconds) is in each section below and in scenarios.json (`klm`).

## O1-A — Is anything dangerous today? (REI, PHI, spray window) - route: Σήμερα top block + the «Κοπή σήμερα» sheet

- Clock: 12:30 Athens · Completed: **partly** · Blocker / limit: REI and PHI lists reached; no spray-window status exists anywhere on this route (thresholds are unsigned; only raw wind/gust/rain numbers are shown).
- Taps 1 · characters 0 · choices 0 · scrolls 5 (403 px) · wall 1923 ms
- KLM estimate: 1.1 (taps) + 0 (choices) + 0 (typing) + 0.5 (scrolling) = **1.6 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → sheet «Κοπή σήμερα»
- Path:
  1. read: REI line
  2. read: urgent line
  3. read: weather tiles
  4. tap: «5 φυτεύσεις» (Για κοπή σήμερα)
  5. read: Σε αναμονή row
  6. read: Σε αναμονή row
  7. read: Σε αναμονή row
  8. read: Σε αναμονή row
  9. read: Άγνωστη αναμονή row
  10. read: Άγνωστη αναμονή row
- Scrolls: 10 px down (sheet body; before read Σε αναμονή row); 65 px down (sheet body; before read Σε αναμονή row); 64 px down (sheet body; before read Σε αναμονή row); 200 px down (sheet body; before read Άγνωστη αναμονή row); 64 px down (sheet body; before read Άγνωστη αναμονή row)
- What the screen said (quoted):
  - REI line 1: Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00
  - Urgent line: Άγνωστη αναμονή · Ράχη Δείτε γιατί
  - Weather tiles: 3–17 °C Σήμερα 6 km/h Ριπές 14 74% Υγρασία 0 mm Βροχή
  - Cut sheet, Σε αναμονή: Σέσκουλα Μεγάλος Κάμπος Τετ 25 Νοε
  - Cut sheet, Σε αναμονή: Σπανάκι Πευκάκια Παρ 4 Δεκ
  - Cut sheet, Σε αναμονή: Ρόκα Πευκάκια Κυρ 22 Νοε
  - Cut sheet, Σε αναμονή: Αντίδια Κοντά στο Ρέμα Τρί 29 Δεκ
  - Cut sheet, Άγνωστη αναμονή: Ρόκα Ράχη άγνωστο
  - Cut sheet, Άγνωστη αναμονή: Πράσο Ανατολικό άγνωστο
  - Spray-window status: no status, verdict or threshold line exists on Σήμερα or in the «Κοπή σήμερα» sheet (only the raw weather tiles above).
- End screenshot: shots/scenario-O1-A-end.png

## O1-B — Is anything dangerous today? - route: Σήμερα top block + the «σε αναμονή» fold on Σήμερα

- Clock: 12:30 Athens · Completed: **partly** · Blocker / limit: Same as O1-A: no spray-window status exists.
- Taps 1 · characters 0 · choices 0 · scrolls 4 (618 px) · wall 1669 ms
- KLM estimate: 1.1 (taps) + 0 (choices) + 0 (typing) + 0.76 (scrolling) = **1.9 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today
- Path:
  1. read: REI line
  2. read: urgent line
  3. read: weather tiles
  4. tap: «6 φυτεύσεις σε αναμονή…» fold
  5. read: held row
  6. read: held row
  7. read: held row
  8. read: held row
  9. read: held row
  10. read: held row
- Scrolls: 355 px down (page; before tap «6 φυτεύσεις σε αναμονή…» fold); 63 px down (page; before read held row); 112 px down (page; before read held row); 88 px down (page; before read held row)
- What the screen said (quoted):
  - REI: Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00
  - Urgent: Άγνωστη αναμονή · Ράχη Δείτε γιατί
  - Held row: Σέσκουλα Μεγάλος Κάμπος 5 αναμονή έως Τετ 25 Νοε, 09:00
  - Held row: Σπανάκι Πευκάκια 14 αναμονή έως Παρ 4 Δεκ, 09:00
  - Held row: Ρόκα Πευκάκια 2 αναμονή έως Κυρ 22 Νοε, 09:00
  - Held row: Ρόκα Ράχη Λείπει αναμονή
  - Held row: Αντίδια Κοντά στο Ρέμα 39 αναμονή έως Τρί 29 Δεκ, 09:00
  - Held row: Πράσο Ανατολικό Λείπει αναμονή
- End screenshot: shots/scenario-O1-B-end.png

## O2 — Which orders for today/tomorrow cannot be covered, by how many crates, per client

- Clock: 12:30 Athens · Completed: **partly** · Blocker / limit: The shortfall is given PER CROP for one day only (tomorrow after 12:00, today before 12:00); the per-client list gives quantities and a «σε αναμονή» mark but no shortfall per client. Today's per-crop shortfall is not shown after 12:00.
- Taps 2 · characters 0 · choices 1 · scrolls 12 (1798 px) · wall 5028 ms
- KLM estimate: 2.2 (taps) + 1.35 (choices) + 0 (typing) + 2.21 (scrolling) = **5.8 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Παραγγελίες» #/demo/orders
- Path:
  1. tap: tab Παραγγελίες
  2. read: board heading
  3. read: board row
  4. read: board row
  5. read: board row
  6. read: board row
  7. read: board row
  8. read: dispatch date
  9. read: client card
  10. read: client card
  11. read: client card
  12. read: client card
  13. read: client card
  14. read: client card
  15. tap (choice): Αύριο (dispatch day)
  16. read: dispatch date
  17. read: client card
  18. read: client card
  19. read: client card
  20. read: client card
  21. read: client card
  22. read: client card
- Scrolls: 122 px down (page; before read board row); 141 px down (page; before read dispatch date); 169 px down (page; before read client card); 115 px down (page; before read client card); 163 px down (page; before read client card); 163 px down (page; before read client card); 115 px down (page; before read client card); 182 px down (page; before read client card); 314 px up (page; before tap Αύριο (dispatch day)); 17 px down (page; before read client card); 115 px down (page; before read client card); 182 px down (page; before read client card)
- What the screen said (quoted):
  - Board heading: Αύριο φεύγουν
  - Per-crop: Άνηθος Λείπουν 1½ Παραγγελία: 1½ · κομμένες σήμερα: 0 Έτοιμες φυτεύσεις: 1 · σε αναμονή (δεν μετρούν): 0 · άγνωστες (δεν μετρούν): 0
  - Per-crop: Αντίδια Λείπουν 2 Παραγγελία: 2 · κομμένες σήμερα: 0 Έτοιμες φυτεύσεις: 0 · σε αναμονή (δεν μετρούν): 1 · άγνωστες (δεν μετρούν): 0
  - Per-crop: Μαϊντανός Λείπουν 14 Παραγγελία: 14 · κομμένες σήμερα: 0 Έτοιμες φυτεύσεις: 1 · σε αναμονή (δεν μετρούν): 0 · άγνωστες (δεν μετρούν): 0
  - Per-crop: Ρόκα Λείπουν 10½ Παραγγελία: 10½ · κομμένες σήμερα: 0 Έτοιμες φυτεύσεις: 0 · σε αναμονή (δεν μετρούν): 1 · άγνωστες (δεν μετρούν): 1
  - Per-crop: Σπανάκι Λείπουν 20 Παραγγελία: 20 · κομμένες σήμερα: 0 Έτοιμες φυτεύσεις: 1 · σε αναμονή (δεν μετρούν): 1 · άγνωστες (δεν μετρούν): 0
  - Dispatch (default day): Παρ 20 Νοε
  - Client (today): Πελάτης Α Σπανάκι: 8 Ρόκα: 2½ σε αναμονή = 10½ κλούβες
  - Client (today): Πελάτης Β Σπανάκι: 4 Μαϊντανός: 4 = 8 κλούβες
  - Client (today): Πελάτης Γ Ρόκα: 6 σε αναμονή Μαϊντανός: 3 = 9 κλούβες
  - Client (today): Πελάτης Δ Σπανάκι: 5 Αντίδια: 2 σε αναμονή = 7 κλούβες
  - Client (today): Πελάτης Ε Μαϊντανός: 5 Άνηθος: 1½ = 6½ κλούβες
  - Client (today): Πελάτης ΣΤ Σπανάκι: 3 Ρόκα: 2 σε αναμονή Μαϊντανός: 2 = 7 κλούβες
  - Dispatch day now: Σάβ 21 Νοε
  - Client (tomorrow): Πελάτης Α Σπανάκι: 8 Ρόκα: 2½ σε αναμονή = 10½ κλούβες
  - Client (tomorrow): Πελάτης Β Σπανάκι: 4 Μαϊντανός: 4 = 8 κλούβες
  - Client (tomorrow): Πελάτης Γ Ρόκα: 6 σε αναμονή Μαϊντανός: 3 = 9 κλούβες
  - Client (tomorrow): Πελάτης Δ Σπανάκι: 5 Αντίδια: 2 σε αναμονή = 7 κλούβες
  - Client (tomorrow): Πελάτης Ε Μαϊντανός: 5 Άνηθος: 1½ = 6½ κλούβες
  - Client (tomorrow): Πελάτης ΣΤ Σπανάκι: 3 Ρόκα: 2 σε αναμονή Μαϊντανός: 2 = 7 κλούβες
  - Any shortfall word in the per-client list: no («Λείπ…» does not occur in the dispatch section)
- End screenshot: shots/scenario-O2-end.png

## O3-A — Can I cut Σπανάκι in Πευκάκια (PHI hold) / Σπανάκι in Μεγάλος Κάμπος (free) today? - route: «Κοπή σήμερα» sheet

- Clock: 12:30 Athens · Completed: **yes**
- Taps 1 · characters 0 · choices 0 · scrolls 1 (10 px) · wall 804 ms
- KLM estimate: 1.1 (taps) + 0 (choices) + 0 (typing) + 0.01 (scrolling) = **1.1 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → sheet «Κοπή σήμερα»
- Path:
  1. tap: «5 φυτεύσεις»
  2. read: Σπανάκι Μεγάλος Κάμπος
  3. read: Σπανάκι Πευκάκια
- Scrolls: 10 px down (sheet body; before read Σπανάκι Πευκάκια)
- What the screen said (quoted):
  - Free: Σπανάκι Μεγάλος Κάμπος
  - Held: Σπανάκι Πευκάκια Παρ 4 Δεκ
- End screenshot: shots/scenario-O3-A-end.png

## O3-B — Same question - route: rows on Σήμερα (free row in the list, held row inside the fold)

- Clock: 12:30 Athens · Completed: **yes**
- Taps 1 · characters 0 · choices 0 · scrolls 2 (355 px) · wall 1046 ms
- KLM estimate: 1.1 (taps) + 0 (choices) + 0 (typing) + 0.44 (scrolling) = **1.5 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today
- Path:
  1. read: Σπανάκι Μεγάλος Κάμπος row
  2. tap: fold «6 φυτεύσεις σε αναμονή…»
  3. read: Σπανάκι Πευκάκια row
- Scrolls: 119 px down (page; before read Σπανάκι Μεγάλος Κάμπος row); 236 px down (page; before tap fold «6 φυτεύσεις σε αναμονή…»)
- What the screen said (quoted):
  - Free: Σπανάκι Μεγάλος Κάμπος ελεύθερη Τελευταία κοπή Πέμ 19 Νοε · 24 κλούβες
  - Held: Σπανάκι Πευκάκια 14 αναμονή έως Παρ 4 Δεκ, 09:00
- End screenshot: shots/scenario-O3-B-end.png

## O4 — Record a harvest: 12 crates of Σπανάκι from Μεγάλος Κάμπος, cut by Νίκος, to the store

- Clock: 12:30 Athens · Completed: **yes**
- Taps 6 · characters 2 · choices 3 · scrolls 1 (364 px) · wall 4067 ms
- KLM estimate: 6.6 (taps) + 4.05 (choices) + 0.56 (typing) + 0.45 (scrolling) = **11.7 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Καταγραφή συγκομιδής» #/demo/today → screen «Σήμερα» #/demo/today
- Path:
  1. tap: Καταγραφή συγκομιδής
  2. tap (choice): chip Σπανάκι (Μεγάλος Κάμπος)
  3. type: Κλούβες «12»
  4. tap (choice): Ποιος έκοψε: Νίκος
  5. tap (choice): Πού πήγαν: Αποθήκη
  6. tap: Καταγραφή (save)
- Scrolls: 364 px down (page; before type Κλούβες)
- What the screen said (quoted):
  - Date/time field pre-filled: 2026-11-20T12:30
  - Confirmation after save: «Η συγκομιδή καταγράφηκε.» is OUT of view (its top is at -983 px of the viewport; a scroll of 991 px would be needed to see it)
  - Where-saved line: not present
  - Screen after save: screen «Σήμερα» #/demo/today, scrollY=1115
- End screenshot: shots/scenario-O4-end.png

## O5 — Create a job for tomorrow (weeding Λάκκα) and assign it to Νίκος

- Clock: 12:30 Athens · Completed: **no** · Blocker / limit: The job form («+ Ανάθεση», also «+» → «Εργασία για αύριο») plans a SPRAY only: plantings, product, worker, date, dose, unit. There is no job kind such as weeding. See O5-note for the closest substitute and O5-spray for a spray job.
- Taps 1 · characters 0 · choices 0 · scrolls 1 (520 px) · wall 1230 ms
- KLM estimate: 1.1 (taps) + 0 (choices) + 0 (typing) + 0.64 (scrolling) = **1.7 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Ανάθεση εργασίας» #/demo/today
- Path:
  1. tap: + Ανάθεση
- Scrolls: 520 px down (page; before tap + Ανάθεση)
- What the screen said (quoted):
  - Job form sections: Φυτεύσεις για ψεκασμό | Προϊόν | Ποιος θα ψεκάσει | Μονάδα δόσης
  - A job-kind choice (weeding/other) on the form: absent: the form is for a spray only (plantings, product, dose, unit)
- End screenshot: shots/scenario-O5-end.png

## O5-note — Closest substitute for O5: a note for tomorrow «Βοτάνισμα Λάκκα - Νίκος» in the «Εργασίες» sheet

- Clock: 12:30 Athens · Completed: **partly** · Blocker / limit: No job kind other than spraying can be created (the job form has no kind choice and requires product, dose and unit). Substitute executed: a free-text note for tomorrow, which is not assigned to anyone.
- Taps 3 · characters 23 · choices 0 · scrolls 3 (2117 px) · wall 2961 ms
- KLM estimate: 3.3 (taps) + 0 (choices) + 6.44 (typing) + 2.61 (scrolling) = **12.3 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → sheet «Εργασίες»
- Path:
  1. tap: «Αύριο 2 · Αργότερα 2» (Εργασίες sheet)
  2. type: Τι να γίνει αύριο; «Βοτάνισμα Λάκκα - Νίκος»
  3. tap: Σημείωση για αύριο (add)
- Scrolls: 778 px down (page; before tap «Αύριο 2 · Αργότερα 2» (Εργασίες sheet)); 1271 px down (sheet body; before type Τι να γίνει αύριο;); 68 px down (sheet body; before tap Σημείωση για αύριο (add))
- What the screen said (quoted):
  - Saved note: «Βοτάνισμα Λάκκα - Νίκος Σάβ 21 Νοε» is in view
  - The note has no worker field and no parcel field; the worker's name exists only inside the free text.
- End screenshot: shots/scenario-O5-note-end.png

## O5-spray — Plan a SPRAY job for tomorrow for Νίκος via «+» → «Εργασία για αύριο» (dose left empty: never typed)

- Clock: 12:30 Athens · Completed: **no** · Blocker / limit: Stopped at the dose: the job cannot be saved without a dose and unit (Συμπληρώστε ό,τι λείπει: φυτείες, προϊόν, εργάτη, ημερομηνία, δόση και μονάδα. | Επιλέξτε μονάδα δόσης.).
- Taps 6 · characters 0 · choices 3 · scrolls 2 (368 px) · wall 4434 ms
- KLM estimate: 6.6 (taps) + 4.05 (choices) + 0 (typing) + 0.45 (scrolling) = **11.1 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → sheet «Γρήγορη προσθήκη» → screen «Ανάθεση εργασίας» #/demo/today
- Path:
  1. tap: floating «+»
  2. tap: «Εργασία για αύριο»
  3. tap (choice): planting Μαϊντανός · Λάκκα
  4. tap (choice): product Υδροξείδιο του χαλκού 35% WG
  5. read: label card
  6. tap (choice): worker Νίκος
  7. read: label dose line
  8. tap: Ανάθεση (save)
- Scrolls: 265 px down (page; before read label card); 103 px down (page; before tap worker Νίκος)
- What the screen said (quoted):
  - Label card: Ετικέτα για αυτό το προϊόν και αυτή την καλλιέργειαΥπογραφή γεωπόνου: Γεωπόνος επίδειξης (φανταστικός) · Κυρ 1 Νοε Δόση: 0,2 kg/στρ. Αναμονή πριν από τη συγκομιδή: 7 ημέρες Επανείσοδος στο χωράφι: 24 ώρες Μέγιστες εφαρμογές: 3
  - Date pre-filled: 2026-11-21
  - Label dose line: Ετικέτα: 0,2 kg/στρ.
  - Dose field left empty on purpose (label data is never typed by this test).
  - After save: Συμπληρώστε ό,τι λείπει: φυτείες, προϊόν, εργάτη, ημερομηνία, δόση και μονάδα. | Επιλέξτε μονάδα δόσης.
- End screenshot: shots/scenario-O5-spray-end.png

## O6 — Fill a spray record up to the point where it could be saved (Σπανάκι · Μεγάλος Κάμπος, Υδροξείδιο του χαλκού 35% WG, Νίκος)

- Clock: 12:30 Athens · Completed: **yes (save not pressed)** · Blocker / limit: Reached the save button with every required field visibly filled; save was not pressed by design, so validation of the last step was not exercised.
- Taps 7 · characters 0 · choices 5 · scrolls 5 (909 px) · wall 5227 ms
- KLM estimate: 7.7 (taps) + 6.75 (choices) + 0 (typing) + 1.12 (scrolling) = **15.6 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Νέος ψεκασμός» #/demo/today
- Path:
  1. tap: Νέος ψεκασμός
  2. tap (choice): planting Σπανάκι · Μεγάλος Κάμπος
  3. tap (choice): product Υδροξείδιο του χαλκού 35% WG
  4. read: label card
  5. tap (choice): Ποιος ψέκασε: Νίκος
  6. tap (choice): start: «πριν από 1 ώρα»
  7. read: label dose line
  8. tap: «Ίδια με την ετικέτα» (copies the stored label dose; nothing typed)
  9. tap (choice): checkbox «Δεν ξέρω (δεν καταγράφεται κίνηση αποθήκης)» under the lot quantity (no amount invented)
- Scrolls: 127 px down (page; before tap product Υδροξείδιο του χαλκού 35% WG); 413 px down (page; before read label card); 125 px down (page; before tap Ποιος ψέκασε: Νίκος); 75 px down (page; before tap «Ίδια με την ετικέτα» (copies the stored label dose; nothing typed)); 169 px down (page; before tap checkbox «Δεν ξέρω (δεν καταγράφεται κίνηση αποθήκης)» under the lot quantity (no amount invented))
- What the screen said (quoted):
  - Label card: Ετικέτα για αυτό το προϊόν και αυτή την καλλιέργειαΥπογραφή γεωπόνου: Γεωπόνος επίδειξης (φανταστικός) · Κυρ 1 Νοε Δόση: 0,2 kg/στρ. Αναμονή πριν από τη συγκομιδή: 7 ημέρες Επανείσοδος στο χωράφι: 24 ώρες Μέγιστες εφαρμογές: 3
  - Start now: 2026-11-20T11:30 · end pre-filled: 2026-11-20T12:30
  - Label dose line: Ετικέτα: 0,2 kg/στρ.
  - Dose after the copy button: 0,2
  - Pressed choices now: Σπανάκι · Μεγάλος Κάμπος | Υδροξείδιο του χαλκού 35% WG | Νίκος | πριν από 1 ώρα | kg/στρ. | PR01-A
  - Quantity-used field present; lot area text: Παρτίδα (προαιρετικό)
  - Save button: «Καταγραφή ψεκασμού», enabled=true (NOT pressed)
- End screenshot: shots/scenario-O6-end.png

## O6-unsigned — Spray record with a product whose label use for the crop is NOT signed (Ρόκα · Ράχη + Δελταμεθρίνη 2,5% EC)

- Clock: 12:30 Athens · Completed: **stopped** · Blocker / limit: A dose would have to be typed by hand; not done, by rule.
- Taps 3 · characters 0 · choices 2 · scrolls 2 (499 px) · wall 2490 ms
- KLM estimate: 3.3 (taps) + 2.7 (choices) + 0 (typing) + 0.61 (scrolling) = **6.6 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Νέος ψεκασμός» #/demo/today
- Path:
  1. tap: Νέος ψεκασμός
  2. tap (choice): planting Ρόκα · Ράχη
  3. tap (choice): product Δελταμεθρίνη 2,5% EC
  4. read: label card
- Scrolls: 418 px down (page; before tap product Δελταμεθρίνη 2,5% EC); 81 px down (page; before read label card)
- What the screen said (quoted):
  - Label card: Ετικέτα για αυτό το προϊόν και αυτή την καλλιέργειαΧωρίς υπογραφή γεωπόνου Δόση: 0,05 L/στρ. Αναμονή πριν από τη συγκομιδή: 7 ημέρες Επανείσοδος στο χωράφι: 24 ώρες Μέγιστες εφαρμογές: 3
  - «Ίδια με την ετικέτα» button present: true
  - Visible alerts/badges: Λείπει ο αριθμός έγκρισης του προϊόντος (χρειάζεται για τον έλεγχο) | Χωρίς υπογραφή γεωπόνου
- End screenshot: shots/scenario-O6-unsigned-end.png

## O6-incomplete — Spray record with a product whose label data is incomplete (Πράσο · Ανατολικό + Σπινοσάντ 48% SC)

- Clock: 12:30 Athens · Completed: **stopped** · Blocker / limit: Dose would have to be typed by hand (no label dose to copy); not done, by rule.
- Taps 3 · characters 0 · choices 2 · scrolls 2 (561 px) · wall 2493 ms
- KLM estimate: 3.3 (taps) + 2.7 (choices) + 0 (typing) + 0.69 (scrolling) = **6.7 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Νέος ψεκασμός» #/demo/today
- Path:
  1. tap: Νέος ψεκασμός
  2. tap (choice): planting Πράσο · Ανατολικό
  3. tap (choice): product Σπινοσάντ 48% SC
  4. read: label card
- Scrolls: 273 px down (page; before tap product Σπινοσάντ 48% SC); 288 px down (page; before read label card)
- What the screen said (quoted):
  - Label card: Ετικέτα για αυτό το προϊόν και αυτή την καλλιέργεια ΑΠΟΚΛΕΙΣΜΕΝΟ: λείπουν στοιχεία ετικέτας, δεν μπορεί να χρησιμοποιηθεί Δόση: 0,025 L/στρ. Αναμονή πριν από τη συγκομιδή: 7 ημέρες Επανείσοδος στο χωράφι: 12 ώρες Μέγιστες εφαρμογές: Δεν έχει συμπληρωθεί
  - «Ίδια με την ετικέτα» button present: true
  - Visible alerts/badges: Λείπει ο αριθμός έγκρισης του προϊόντος (χρειάζεται για τον έλεγχο) | ΑΠΟΚΛΕΙΣΜΕΝΟ: λείπουν στοιχεία ετικέτας, δεν μπορεί να χρησιμοποιηθεί
- End screenshot: shots/scenario-O6-incomplete-end.png

## O7 — Add an order: a client wants 10 crates of spinach tomorrow (Πελάτης Α)

- Clock: 12:30 Athens · Completed: **yes**
- Taps 6 · characters 2 · choices 2 · scrolls 2 (2214 px) · wall 5213 ms
- KLM estimate: 6.6 (taps) + 2.7 (choices) + 0.56 (typing) + 2.73 (scrolling) = **12.6 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Παραγγελίες» #/demo/orders → screen «Πελάτες» #/demo/orders → screen «Πελάτης Α» #/demo/orders
- Path:
  1. tap: tab Παραγγελίες
  2. tap: Πελάτες
  3. tap (choice): Πελάτης Α
  4. tap (choice): crop Σπανάκι
  5. type: Κλούβες «10»
  6. tap: Αποθήκευση
- Scrolls: 1909 px down (page; before tap Πελάτες); 305 px down (page; before type Κλούβες)
- What the screen said (quoted):
  - Crop chips offered: 17
  - Day pre-filled: 2026-11-21
  - Confirmation after save: «Η παραγγελία καταχωρίστηκε.» is in view
  - Order list on the page after save: Σάβ 21 Νοε · Σπανάκι · 10 κλούβες
- End screenshot: shots/scenario-O7-end.png

## O8 — What leaves TODAY for each client, is it ready, and mark one load as loaded (clock 07:00, before the 12:00 switch)

- Clock: 07:00 Athens · Completed: **partly** · Blocker / limit: A load can be marked «Φορτώθηκε» per client AND per crop, only from the crop sheet of the board (one crop at a time); the per-client dispatch list has no such action and no ready/not-ready state; there is no «delivered» state.
- Taps 4 · characters 0 · choices 1 · scrolls 8 (1658 px) · wall 5967 ms
- KLM estimate: 4.4 (taps) + 1.35 (choices) + 0 (typing) + 2.04 (scrolling) = **7.8 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Παραγγελίες» #/demo/orders → sheet «Σπανάκι» → screen «Παραγγελίες» #/demo/orders
- Path:
  1. tap: tab Παραγγελίες
  2. read: board heading
  3. read: dispatch date
  4. read: client card
  5. read: client card
  6. read: client card
  7. read: client card
  8. read: client card
  9. read: client card
  10. tap (choice): board crop «Σπανάκι»
  11. tap: «Φορτώθηκε» for the first client
  12. tap: close sheet
- Scrolls: 263 px down (page; before read dispatch date); 169 px down (page; before read client card); 115 px down (page; before read client card); 163 px down (page; before read client card); 163 px down (page; before read client card); 115 px down (page; before read client card); 182 px down (page; before read client card); 488 px up (page; before tap board crop «Σπανάκι»)
- What the screen said (quoted):
  - Board heading: Σήμερα φεύγουν
  - Dispatch day: Παρ 20 Νοε
  - Client: Πελάτης Α Σπανάκι: 8 Ρόκα: 2½ σε αναμονή = 10½ κλούβες
  - Client: Πελάτης Β Σπανάκι: 4 Μαϊντανός: 4 = 8 κλούβες
  - Client: Πελάτης Γ Ρόκα: 6 σε αναμονή Μαϊντανός: 3 = 9 κλούβες
  - Client: Πελάτης Δ Σπανάκι: 5 Αντίδια: 2 σε αναμονή = 7 κλούβες
  - Client: Πελάτης Ε Μαϊντανός: 5 Άνηθος: 1½ = 6½ κλούβες
  - Client: Πελάτης ΣΤ Σπανάκι: 3 Ρόκα: 2 σε αναμονή Μαϊντανός: 2 = 7 κλούβες
  - Buttons in the dispatch section: «‹» «Σήμερα» «Αύριο» «›» «Αντιγραφή για οδηγό»
  - Crop sheet: Ποιος παραγγέλνει / Πελάτης Α / 8 κλούβες / Φορτώθηκε / Πελάτης Β / 4 κλούβες / Φορτώθηκε / Πελάτης Δ / 5 κλούβες / Φορτώθηκε / Πελάτης ΣΤ / 3 κλούβες / Φορτώθηκε / Συγκομιδή στην αποθήκη / Στην αποθήκη: 46 / Καλύπτεται από την αποθήκη / Αντιγραφή κειμένου
  - Button now: «Φορτώθηκε · αναίρεση»
  - Store row Σπανάκι before: «Σπανάκι 46 κλούβες 4 ημ. στην αποθήκη» · after: «Σπανάκι 38 κλούβες · φορτώθηκαν 8 4 ημ. στην αποθήκη»
  - Dispatch card of that client after marking: Πελάτης Α Σπανάκι: 8 Ρόκα: 2½ σε αναμονή = 10½ κλούβες
- End screenshot: shots/scenario-O8-end.png

## O8-noon — Same at 12:30: what leaves TODAY per client, and can today's load be marked?

- Clock: 12:30 Athens · Completed: **partly** · Blocker / limit: After 12:00 the board and its crop sheets are for TOMORROW; today's loads are only in the per-client dispatch list, which has no «Φορτώθηκε» action.
- Taps 2 · characters 0 · choices 1 · scrolls 8 (1658 px) · wall 4467 ms
- KLM estimate: 2.2 (taps) + 1.35 (choices) + 0 (typing) + 2.04 (scrolling) = **5.6 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Παραγγελίες» #/demo/orders → sheet «Σπανάκι»
- Path:
  1. tap: tab Παραγγελίες
  2. read: board heading
  3. read: dispatch date
  4. read: client card
  5. read: client card
  6. read: client card
  7. read: client card
  8. read: client card
  9. read: client card
  10. tap (choice): board crop «Σπανάκι»
- Scrolls: 263 px down (page; before read dispatch date); 169 px down (page; before read client card); 115 px down (page; before read client card); 163 px down (page; before read client card); 163 px down (page; before read client card); 115 px down (page; before read client card); 182 px down (page; before read client card); 488 px up (page; before tap board crop «Σπανάκι»)
- What the screen said (quoted):
  - Board heading: Αύριο φεύγουν
  - Dispatch day: Παρ 20 Νοε
  - Client: Πελάτης Α Σπανάκι: 8 Ρόκα: 2½ σε αναμονή = 10½ κλούβες
  - Client: Πελάτης Β Σπανάκι: 4 Μαϊντανός: 4 = 8 κλούβες
  - Client: Πελάτης Γ Ρόκα: 6 σε αναμονή Μαϊντανός: 3 = 9 κλούβες
  - Client: Πελάτης Δ Σπανάκι: 5 Αντίδια: 2 σε αναμονή = 7 κλούβες
  - Client: Πελάτης Ε Μαϊντανός: 5 Άνηθος: 1½ = 6½ κλούβες
  - Client: Πελάτης ΣΤ Σπανάκι: 3 Ρόκα: 2 σε αναμονή Μαϊντανός: 2 = 7 κλούβες
  - Crop sheet (which day?): Ποιος παραγγέλνει / Πελάτης Α / 8 κλούβες / Φορτώθηκε / Πελάτης Β / 4 κλούβες / Φορτώθηκε / Πελάτης Δ / 5 κλούβες / Φορτώθηκε / Πελάτης ΣΤ / 3 κλούβες / Φορτώθηκε / Συγκομιδή στην αποθήκη / Στην αποθήκη: 46 / Καλύπτεται από την αποθήκη / Αντιγραφή κειμένου
- End screenshot: shots/scenario-O8-noon-end.png

## O9 — How many crates of each crop are in store now, and how old

- Clock: 12:30 Athens · Completed: **yes**
- Taps 1 · characters 0 · choices 0 · scrolls 4 (1711 px) · wall 2330 ms
- KLM estimate: 1.1 (taps) + 0 (choices) + 0 (typing) + 2.11 (scrolling) = **3.2 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Παραγγελίες» #/demo/orders
- Path:
  1. tap: tab Παραγγελίες
  2. read: store row
  3. read: store row
  4. read: store row
  5. read: store note
- Scrolls: 1392 px down (page; before read store row); 99 px down (page; before read store row); 99 px down (page; before read store row); 121 px down (page; before read store note)
- What the screen said (quoted):
  - Store: Ρόκα 12 κλούβες 6 ημ. στην αποθήκη
  - Store: Μαϊντανός 19 κλούβες 5 ημ. στην αποθήκη
  - Store: Σπανάκι 46 κλούβες 4 ημ. στην αποθήκη
  - Store notes: Μετρούνται μόνο εγγραφές με προορισμό. Οι παλιές εγγραφές δεν προστίθενται στην αποθήκη.
- End screenshot: shots/scenario-O9-end.png

## O10 — What was sprayed on parcel Πευκάκια in the last 30 days

- Clock: 12:30 Athens · Completed: **yes**
- Taps 2 · characters 0 · choices 1 · scrolls 4 (984 px) · wall 3429 ms
- KLM estimate: 2.2 (taps) + 1.35 (choices) + 0 (typing) + 1.21 (scrolling) = **4.8 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → screen «Χωράφια» #/demo/parcels → screen «Πευκάκια» #/demo/parcels
- Path:
  1. tap: tab Χωράφια
  2. tap (choice): parcel Πευκάκια
  3. read: timeline spray event
  4. read: timeline spray event
  5. read: oldest event (to be sure nothing older inside 30 days is cut)
- Scrolls: 70 px down (page; before tap parcel Πευκάκια); 325 px down (page; before read timeline spray event); 102 px down (page; before read timeline spray event); 487 px down (page; before read oldest event (to be sure nothing older inside 30 days is cut))
- What the screen said (quoted):
  - Timeline events shown: 10
  - Spray event: Ψεκασμός: Αζοξυστροβίνη 25% SC · Σπανάκι · είσοδος μετά τις Σάβ 21 Νοε, 09:00 · συγκομιδή μετά τις Παρ 4 Δεκ, 09:00 09:00
  - Spray event: Ψεκασμός: Σπινοσάντ 48% SC · Ρόκα · είσοδος μετά τις Πέμ 19 Νοε, 21:00 · συγκομιδή μετά τις Κυρ 22 Νοε, 09:00 Πέμ 19 Νοε, 09:00
  - Oldest event shown: Σπορά: Ρόκα Δευ 19 Οκτ
- End screenshot: shots/scenario-O10-end.png

## O11 — Can I spray this afternoon? (wind / gust / rain, what the app shows)

- Clock: 12:30 Athens · Completed: **yes (information only)** · Blocker / limit: The app shows numbers; it gives no verdict (correct while thresholds are unsigned).
- Taps 3 · characters 0 · choices 2 · scrolls 2 (643 px) · wall 2755 ms
- KLM estimate: 3.3 (taps) + 2.7 (choices) + 0 (typing) + 0.79 (scrolling) = **6.8 s** (estimate, not measured)
- Screens/sheets visited: screen «Σήμερα» #/demo/today → sheet «Καιρός»
- Path:
  1. read: weather tiles
  2. tap: weather card
  3. tap (choice): hour 15:00
  4. read: hour 15:00 detail
  5. tap (choice): hour 18:00
  6. read: hour 18:00 detail
- Scrolls: 252 px down (sheet body; before tap hour 15:00); 391 px down (sheet body; before tap hour 18:00)
- What the screen said (quoted):
  - Σήμερα tiles: 3–17 °C Σήμερα 6 km/h Ριπές 14 74% Υγρασία 0 mm Βροχή
  - Hour 15:00: 17 °C Θερμοκρασία 17 °C Άνεμος 22 km/h Άνεμος από Ν · 180° Ριπές 34 km/h Υγρασία 48% Πιθανότητα βροχής 30% Βροχή αυτή την ώρα 0,2 mm
  - Hour 18:00: 11 °C Θερμοκρασία 11 °C Άνεμος 14 km/h Άνεμος από ΝΔ · 225° Ριπές 22 km/h Υγρασία 60% Πιθανότητα βροχής 40% Βροχή αυτή την ώρα 0,4 mm
  - Verdict words in the sheet (κατάλληλ/ακατάλληλ/μην ψεκάσετε/ok): none
  - Source/issue lines: Πηγή: δεδομένα επίδειξης (χωρίς πηγή) · Εκδόθηκε: άγνωστο: δεν αναγράφεται ώρα έκδοσης
- End screenshot: shots/scenario-O11-end.png

## W1 — Worker (Νίκος): see own jobs today and mark one done

- Clock: 12:30 Athens · Completed: **yes**
- Taps 4 · characters 0 · choices 1 · pickers 1 · scrolls 3 (1487 px) · wall 2667 ms
- KLM estimate: 4.4 (taps) + 1.35 (choices) + 0 (typing) + 1.83 (scrolling) = **7.6 s** (estimate, not measured)
- Screens/sheets visited: worker screen · Δουλειές
- Path:
  1. read: job card
  2. read: recurring today
  3. tap: ✓ Έγινε
  4. picker: Έναρξη ψεκασμού (picker) «2026-11-20T11:30»
  5. tap: confirm
- Scrolls: 261 px down (page; before read job card); 908 px down (page; before read recurring today); 318 px up (page; before tap ✓ Έγινε)
- What the screen said (quoted):
  - Job card: Bacillus thuringiensis υποείδος kurstaki WG Τετ 18 Νοε Μαϊντανός · Λάκκα Δόση: 0,1 kg/στρ. Το προϊόν και η δόση ορίζονται από τον υπεύθυνο. Δεν αλλάζουν εδώ. ✓ Έγινε ✗ Δεν έγινε
  - Recurring today: Επαναλαμβανόμενες σήμερα Καθαρισμός αποθήκης
  - Start field value before: «» · end field: «2026-11-20T12:30»
  - Toast right after confirm: Θα καταγραφεί σε 10″. Αναίρεση
  - Job still listed under today right after confirm: false
  - «Έχουν γίνει» after the 10 s hold: Bacillus thuringiensis υποείδος kurstaki WG Έγινε · 12:30 | Προπυζαμίδη 40% SC Έγινε · Τρί 17 Νοε, 09:00 | Μανδιπροπαμίδη 25% SC Έγινε · Πέμ 5 Νοε, 09:00 | Bacillus amyloliquefaciens QST 713, 1,34% SC Έγινε · Σάβ 31 Οκτ, 09:00
- End screenshot: shots/scenario-W1-end.png

## W2 — Worker (Νίκος): record a harvest of 12 crates of Σπανάκι (Μεγάλος Κάμπος) to the store

- Clock: 12:30 Athens · Completed: **yes**
- Taps 7 · characters 0 · choices 2 · scrolls 3 (1076 px) · wall 5121 ms
- KLM estimate: 7.7 (taps) + 2.7 (choices) + 0 (typing) + 1.33 (scrolling) = **11.7 s** (estimate, not measured)
- Screens/sheets visited: worker screen · Δουλειές → worker screen · Συγκομιδή
- Path:
  1. tap: tab Συγκομιδή
  2. tap (choice): chip Σπανάκι
  3. tap: +10
  4. tap: +
  5. tap: +
  6. tap (choice): Αποθήκη
  7. tap: Καταγραφή (save)
- Scrolls: 136 px down (page; before tap chip Σπανάκι); 835 px down (page; before tap +10); 105 px down (page; before tap Αποθήκη)
- What the screen said (quoted):
  - Counter shows: 12
  - Confirmation after save: «Καταγράφηκαν 12 κλούβες – Σπανάκι» is OUT of view (its top is at -691 px of the viewport; a scroll of 699 px would be needed to see it)
- End screenshot: shots/scenario-W2-end.png

## W3 — Worker: is parcel Πευκάκια safe to enter? and Λάκκα?

- Clock: 12:30 Athens · Completed: **yes**
- Taps 0 · characters 0 · choices 0 · scrolls 0 (0 px) · wall 36 ms
- KLM estimate: 0 (taps) + 0 (choices) + 0 (typing) + 0 (scrolling) = **0 s** (estimate, not measured)
- Screens/sheets visited: worker screen · Δουλειές
- Path:
  1. read: REI line
- What the screen said (quoted):
  - REI/blocked lines on the worker jobs screen: 1
  - Line: Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00
  - Λάκκα: no line names it, so the screen says nothing about it (safe is shown only as the absence of a line).
- End screenshot: shots/scenario-W3-end.png

