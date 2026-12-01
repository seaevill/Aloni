# Farmer perspective: one working day with Aloni

> **SIMULATION.** This is a reviewer playing the farmer from documents and measurements. It is not Bora. Only Bora, on his own iPhone, outdoors, can confirm or reject what follows.

**Evidence:** `$S/pe/evidence/` (main bc05bca, season Demo, Chromium 375×812, Fri 20 Nov 2026). "KLM" means an estimated time, not a measured human time. Nothing was tested on WebKit or with gloves.

**Persona (sources only).** I grow leafy greens and herbs on the Megara plain. I sell them by the crate to regular clients. Every morning I tell the workers how many crates of each crop to cut and pack (PROJECT-HISTORY). I used to keep a notebook: clients on the right page, product totals on the left, and the two totals had to match. On the page of 4 Oct they did not: 166 vs 174 (notebook-1.png). My count of that page is roughly 90 order lines for about 15 clients, many of them in ½ crates; that is my reading of handwriting, so it is approximate. Then came Κλούβες, an app on my iPhone (reference/klouves). There I type a number on a keypad and tap a crop. It has product totals with a ✓ «έτοιμο» per product, «Έτοιμα x / y», «Copy text for employees» (crop → crates, total) and «copy previous day».

**Assumptions** (kept to four):
- I read Aloni in Greek. Bora's real setting is unknown: he asked for English as the default in Κλούβες.
- I keep writing orders in Κλούβες and load its backup file into Aloni. This is still an open decision (research §8).
- My workers have the worker screen on a phone. Also an open decision.
- My day is the Demo day.

## 1. Verdict

- **What helps most:** the safety layer.
  - The red re-entry line is at the top.
  - Held plantings are locked in the harvest form and never count as supply.
  - The spray record copies the signed label dose.
  - Every harvest lowers the order gap and raises the store count by itself.
- **What costs most:** the morning.
  - The order gap is below the first screen.
  - Aloni cannot tell my workers what to cut.
  - Loading cannot be marked after 12:00.
  - After a save, the confirmation is off screen, so I worry whether it saved.

## 2. The day

| When | I want | Where in Aloni | Cost (measured) | What annoyed me | Without Aloni |
|---|---|---|---|---|---|
| 06:45 | What leaves today, what is short, which field is closed | Σήμερα (today-el-morning-first.png). Red «Πευκάκια · Επανείσοδος έως Σάβ 21 Νοε, 09:00» on top. Gap line «Για σήμερα λείπουν 48 κλούβες…» at y 1,138. Tap → «Σήμερα φεύγουν» per crop = my left notebook page (L20) | Safety: O1-A, 1 tap, 1.6 s. Shortage: O2, 2 taps + 12 scrolls (1,798 px), 5.8 s, only partly: per crop, never per client | Orders get 0 px of the first screen (today-inventory). Spinach shows «Λείπουν 20», but its sheet says «Καλύπτεται από την αποθήκη» with 46 in store (B8). Which one do I tell the workers? Nothing shows when I last loaded the Κλούβες file, and the load button is ≈2,800 px down Παραγγελίες (tab-orders-el-full.png) | The product-totals tab in Κλούβες, one screen |
| 07:00 | Can I spray this afternoon? | Weather tiles → «Καιρός» → hour | O11: 3 taps, 6.8 s, numbers only (correct: thresholds unsigned) | The tile says 6 km/h, gusts 14. The 15:00 row says 22, gusts 34 (B9; Demo hours). For a real farm the hourly rows are not on the phone yet (tp-11, on hold) | assumed: a weather app |
| 07:15 | Νίκος: cut 20 spinach; Θεόδωρος: weed Λάκκα | Nothing turns orders into a cut list (ar-1a…1c on hold). «+ Ανάθεση» only plans a spray (O5 blocked). The worker harvest tab has no target (worker-harvest-el-full.png) | Substitute O5-note: 3 taps + 23 characters, 12.3 s, assigned to nobody | Κλούβες did this in one tap | Κλούβες copy text → WhatsApp, or I say it at the gate |
| 08:00–11:00 | Record crates | «Καταγραφή συγκομιδής» (form-harvest-el-full@2x.png) | O4: 6 taps, 3 choices, 11.7 s. Worker W2: 7 taps, 11.7 s. Gap 48 → 36 and store 46 → 58 by themselves (L7, L9) | The «saved» message is 983 px above the screen (owner) and 691 px (worker) (B1), so I might record twice. Tapping the free spinach row opens a sheet, not the form (dv-24). Orders come in ½ crates, the harvest takes whole crates (dt-10). «Κόλιανδρο Πευκάκια ελεύθερη» with an open chip, while Πευκάκια is under re-entry (B7) | Notebook, or nothing |
| 11:30 | Tick what is on the truck, per client | Παραγγελίες → crop → «Φορτώθηκε» per client; «Αντιγραφή για οδηγό» | O8 (07:00): 4 taps, 7.8 s for one crop. Whole Demo day: 13 client-crop pairs in 5 sheets ≈ 23 taps (my estimate from O8) | The per-client card I read never shows the tick (L13). After 12:00 the board jumps to tomorrow and today cannot be marked (O8-noon). There is no «delivered» | Κλούβες ✓ per product, «Έτοιμα x / y» |
| 18:00 | What was cut, what left, tomorrow's gap | Σήμερα (identical to 12:30); «Τι έγινε σήμερα» at y 1,538 | Reading only | The same 12 crates in 3 sentences (D12). Overdue jobs 3 times (D7). One spray counted as «1» and «Αναλυτικά (2)» (B5). The gap line correctly says «Για αύριο» | Walk the fields, phone calls |
| Weekly | A spray and its record | «Νέος ψεκασμός» (O6); Χωράφια → Πευκάκια (O10) | O6: 7 taps, 5 choices, 15.6 s, nothing typed; tank sum «11,6 στρ. × 0,2 kg = 2,32 kg». O10: 2 taps, 4.8 s | «Ίδια με την ετικέτα» is also offered on an unsigned and a blocked label (B10, not pressed). «10 εγγραφές χρειάζονται συμπλήρωση» shows every morning | Paper (assumed) |
| Weekly | A client's tally | Πελάτες → Πελάτης Α | — | It says «Δεν υπάρχουν παραγγελίες», while the list says 70½ crates this week. A new order makes a second «Πελάτης Α» card (B2). There is no statement (L18) | Κλούβες day by day, memory |

## 3. Miss it / never use it

**I would miss these if Aloni disappeared tomorrow:**
1. Knowing what I must not cut or enter.
   - Held list: 1 tap, 1.1 s (O3-A).
   - Locked harvest chips.
   - Worker re-entry line: 0 taps (W3).
   - Paper cannot cross 12 plantings with their labels.
2. A spray record from the label, with nothing typed, plus the register. Electronic records are required from 1 Jan 2027 (research §2.1).
3. The crate arithmetic done for me: cut → gap → store (L7, L9), which ends the «166 vs 174» error.
4. «Αντιγραφή για οδηγό», and a parcel's spray history in 2 taps (O10).

**I would never use these:**
1. «+ Ανάθεση» for daily work: it only plans sprays (O5).
2. Typing orders on the client page: 6 taps and 1,909 px of scrolling for one line (O7), against roughly 90 lines a day. I would stay in Κλούβες.
3. The per-client dispatch card as a loading checklist: it has no state (L13).
4. «Τι έγινε σήμερα» at 07:00: nothing new, only repeats (D6–D8).

## 4. Ratings

| Screen | 1–5 | Why |
|---|---|---|
| Σήμερα | 3 | Safety first is right, but the order gap and the jobs are below the first screen |
| Παραγγελίες | 3 | It has my left page and the driver text, but it is 4,925 px long, gives no shortage per client, and gives two answers for spinach |
| Harvest form | 3 | It locks held plantings, but the «saved» message is off screen |
| Spray form | 4 | It copies the label and shows the tank sum; I type nothing |
| «Ανάθεση εργασίας» | 2 | It cannot send a worker to weed or cut |
| Weather sheet | 3 | Hourly gusts, no verdict, but Demo only for now |
| Χωράφια / parcel page | 4 | The spray history is 2 taps away |
| Πελάτες / client page | 1 | It shows «no orders» for a client who has orders |
| Worker screen | 3 | The re-entry line costs 0 taps and «✓ Έγινε» is big, but it shows no crate target and W1 needs 1,487 px of scrolling |

## 5. Words I would misread (language-samples.md)

- **tr «Kasa» (#49)** is the Ταμείο menu, but «kasa» means crate everywhere else. A Turkish speaker opens it looking for crates.
- **«Φόρτωση αντιγράφου Κλούβες» (loading a file)** sits on the same tab as «Φορτώθηκε» (crates on the truck). «Κλούβες» is both the app and the crates.
- **«Αποθήκη» (#42, #47)** means the crate store and also the chemicals shelf.
- **«Επανείσοδος έως / είσοδος μετά τις / Επανείσοδος από» (#5, #58, #61)** all name one instant. I would say «Μην μπείτε μέχρι…» (dt-11 pending). This is a safety text, so it changes last.
- **«Ανάθεση εργασίας»** heads a spray-only form.
- **The board line (#38)** reads like a table, not speech.
- **«Φορτώθηκε» (#62)** is a button that reads like a state.
- **The error in B4** lists fields as missing although they are filled.
- **«Φόρτωσε…» (orders.note)** uses the informal εσύ, while the rest of the app says «Φορτώστε» (dt-2).

## 6. Findings

| # | What | Evidence | Who it hurts | How often |
|---|---|---|---|---|
| F1 | The order gap and the jobs are not on the first screen | today-inventory (orders/jobs 0 px of 755; line y 1,138) | Bora | daily |
| F2 | Aloni cannot tell workers what to cut; jobs are spray-only | O5, O5-note, worker-harvest shot; PROJECT-HISTORY morning routine | Bora, workers | daily |
| F3 | The «saved» message after a harvest is off screen | B1 (−983 / −691 px) | both | every harvest |
| F4 | Two answers for the same crop and day: «Λείπουν 20» vs «Καλύπτεται από την αποθήκη» | B8, E2 | Bora | daily |
| F5 | Loading: one crop at a time, not markable after 12:00, no tick on the client card, no «delivered» | O8, O8-noon, L13, L14 | Bora | daily |
| F6 | Orders reach Aloni only by importing the Κλούβες file, with no load time shown; typing them in costs 6 taps per line | orders.note, O7, notebook-1 | Bora | daily |
| F7 | A parcel under re-entry while a crop on it shows «ελεύθερη» with an open chip | B7, D9 | workers | each spray |
| F8 | The client page contradicts the list, and there is no client tally | B2, L18 | Bora | weekly |
| F9 | Repeats make Σήμερα 2,080 px long | D3, D7, D8, D12, B5 | Bora | daily |
| F10 | Words collide | §5 | Bora (tr), workers | daily |

## 7. Proposals (ranked; costs are rough)

### P1. Put the gap line on the first screen

- **Benefit:** I can read how many crates are short without scrolling. Today the line is at y 1,138.
- **Cost:** S. The register line (ar-2b) moves below the cut list and stays on Σήμερα.
- **Risks:** The REI and unknown-wait lines stay above the gap line. ar-2b placement was Bora's decision, so he must agree.
- **Success:** An e2e test at 375×812 (07:00 and 12:30) finds the REI line, the unknown-wait line and the loads line all inside 0–755 px. Bora reads the answer in ≤5 s on his phone.
- **Queue:** dv-29, dv-10.

### P2. Show the «saved» message where the eye is

- **Benefit:** The confirmation is visible after a save (now −983 / −691 px), so no double records. Records are append-only, so a duplicate needs an amending row.
- **Cost:** S.
- **Risks:** None to safety. The 10 s undo window stays.
- **Success:** e2e for O4 and W2: the confirmation is in the viewport, WebKit included.
- **Queue:** B1; dv-23, ev-48.

### P3. «Αντιγραφή για τους εργάτες» on the loads sheet (first slice of ar-1b)

- **What the text holds:** the day, then each crop with crates still needed (ordered − cut today), then the total. No clients, no prices. It works like Κλούβες, but it knows the waiting periods.
- **Benefit:** Today Aloni cannot do this (O5). With it, it takes 2 taps from Σήμερα.
- **Cost:** S. It reuses copyText and the board numbers.
- **Risks (safety):**
  - A crop whose plantings are all held or unknown reads «σε αναμονή – όχι κοπή», never a number (QA P0-2).
  - Owner only. Works offline.
- **Success:**
  - e2e: the text equals the board numbers, and Ρόκα (all held) never shows a number.
  - Bora's count: mornings he still copied from Κλούβες.
- **Queue:** ar-1a, ar-1b.

### P4. One answer for «missing»

- **Benefit:** The board chip and the crop sheet agree. Today: «Λείπουν 20» vs «Καλύπτεται», 46 in store.
- **Cost:** S–M, after Bora decides (Q2).
- **Risks:** Held lots never count. Store crates already passed the harvest gate.
- **Success:** e2e: for every crop and day the chip and the sheet agree, and Σήμερα's total equals their sum.
- **Queue:** none found.

### P5. Load the way I load

- **What changes:**
  - The crop sheet follows the «Σήμερα | Αύριο» choice, not the 12:00 clock.
  - The client card shows «φορτώθηκαν 8 από 10½».
- **Benefit:** O8-noon goes from impossible to possible, and L13 goes from missing to existing.
- **Cost:** M.
- **Risks:** Loads change the store count, so they stay append-only with undo. Works offline.
- **Success:** e2e at 12:30: marking today's Πελάτης Α Σπανάκι takes ≤4 taps, and the card shows it.
- **Queue:** none found.

### P6. The free cut row opens the harvest form with that planting chosen

- **Benefit:** O4 goes from 6 taps / 3 choices to 5 / 2. KLM 11.7 → about 9 s (estimate). I can no longer mis-pick among the chips.
- **Cost:** S–M.
- **Risks:** Only on free rows; the form's PHI gate still decides.
- **Success:** e2e budget for O4 ≤5 taps.
- **Queue:** dv-24.

### P7. Show when the orders were loaded, and put the load button next to the board

- **Benefit:** No gap computed from yesterday's file. Today no load time is shown anywhere, and the button is ≈2,800 px down.
- **Cost:** S.
- **Risks:** Display only, in Athens time. The import stays read-only.
- **Success:**
  - e2e: after an import the loads sheet shows «… Παρ 20 Νοε, 06:40», and the button is ≤1 screen from the board.
  - Bora counts the mornings with wrong numbers.
- **Queue:** none found. Depends on Q1.

### P8. Fix the colliding words

- **What changes:** tr «Kasa» (Ταμείο), «Φόρτωση αντιγράφου», «Ανάθεση εργασίας» → «Ανάθεση ψεκασμού», the B4 error text, and one phrase for re-entry (that one last, with the agronomist and a Hindi check).
- **Benefit:** fewer wrong taps.
- **Cost:** S.
- **Risks:** Safety strings change last, and the glossary needs Bora's approval.
- **Success:** Bora reads 10 screens aloud and marks the words he would not say; the count falls.
- **Queue:** dt-2, dl-1, dt-11, ev-47.

## 8. Must not change

- The red re-entry line at the top of Σήμερα and on the worker screen.
- Locked held chips; held and unknown never count as supply.
- No dose means no job (O5-spray). The label is copied, never invented.
- No spray verdict while the thresholds are unsigned (O11).
- Honest «δεν ξέρουμε / άγνωστο».
- The ½ crates in orders.
- The read-only Κλούβες import.
- «Αντιγραφή για οδηγό».
- The 10 s undo on «Έγινε».
- The Demo ribbon.

## 9. Questions only Bora or his agronomist can answer

1. **Bora:** Will you keep writing orders in Κλούβες and load the file into Aloni each morning, or type them into Aloni? (P3, P7)
2. **Bora:** Do crates already in the store go to tomorrow's clients? And when does the last truck leave? Is the 12:00 switch right? (P4, P5)
3. **Agronomist:** During re-entry after a spray on one crop, may workers enter the same parcel to cut another crop (B7, Κόλιανδρο · Πευκάκια)?
