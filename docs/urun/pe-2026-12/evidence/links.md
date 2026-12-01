# Links along the chain order → job → harvest/cut → store → dispatch/delivery → client statement

Walked in the UI of the built app (main bc05bca), season Demo, owner, el, 375×812, clock Fri 20 Nov 2026 12:30 Athens (07:00 where stated). Scripts: scripts/links-probe.cjs, scripts/links-check2.cjs, scenarios O2, O7, O8 (scripts/scenarios.cjs). Raw output: links-probe.json.

«Exists» = a tap on the first item opens the related item. «Partial» = the related item is shown as a number or text, or only part of the way. «Missing» = no element leads there (the places looked at are listed). Taps are counted from the first item already on screen.

## Where each link of the chain lives

| Chain item | Where it is in the UI |
|---|---|
| Order | Παραγγελίες tab: board «Αύριο φεύγουν» (per crop; «Σήμερα φεύγουν» before 12:00), «Αποστολή ανά πελάτη» (per client per day), «Παραγγελίες ανά εβδομάδα»; Πελάτες → customer page («Παραγγελίες», «Νέα παραγγελία»). Orders come from the Κλούβες import or are typed on the customer page. |
| Job | Σήμερα (overdue/today cards, «Αύριο 2 · Αργότερα 2» → sheet «Εργασίες»), job sheet, worker screen. Jobs are spray jobs only (see scenarios O5). |
| Harvest / cut | Σήμερα «Καταγραφή συγκομιδής» (form), cut rows, «Τι έγινε σήμερα»; Ιστορικό «Συγκομιδές»; Παραγγελίες «Κλούβες που κόπηκαν, 7 ημέρες» (sheet with rows); parcel page timeline. |
| Store | Παραγγελίες «Συγκομιδή στην αποθήκη» (per crop: crates, days in store); store-row sheet. Fed only by harvests whose destination is «Αποθήκη». (Άλλα → «Αποθήκη» is a different thing: plant-protection products and fertiliser.) |
| Dispatch / delivery | Παραγγελίες «Αποστολή ανά πελάτη» (list + «Αντιγραφή για οδηγό»); the crop sheet opened from a board row: «Ποιος παραγγέλνει», one «Φορτώθηκε» button per client; harvest form destination «Απευθείας φόρτωση» (receiver name and phone as free text). No «delivered» state exists. |
| Client statement | Not found. Άλλα → «Ταμείο» is a personal income/expense book («Προσωπικό βιβλίο εσόδων–εξόδων, όχι λογιστικά βιβλία.»): sales rows carry a date and a crop («560,00 € · Πωλήσεις / Τετ 18 Νοε · Σπανάκι»), no client. The customer page has phone, note, orders and the new-order form; no amounts. |

## Pairs, both directions

| # | From → to | Status | How (taps) / where looked |
|---|---|---|---|
| L1 | Order → job | Missing | Looked at: board crop title (opens the crop sheet: clients, «Φορτώθηκε», store), board chip «Λείπουν N» (not tappable), dispatch client card, item line and «σε αναμονή» mark (not tappable), customer order row «Σάβ 21 Νοε · Σπανάκι · 10 κλούβες» (not tappable). None names or opens a job. |
| L2 | Job → order | Missing | Job sheet sections: «Είδος εργασίας», «Ημερομηνία», «Ανατέθηκε σε», «Γιατί δεν έγινε», «Φυτά και χωράφια», «Πώς ήταν να γίνει», «Καιρός», «Εγγραφή ψεκασμού», «Συγκομιδές στα ίδια φυτά από τότε». No order or client. |
| L3 | Order shortfall → planting that could cover it | Partial | Board row: «Έτοιμες φυτεύσεις: 1 · σε αναμονή (δεν μετρούν): 1 · άγνωστες (δεν μετρούν): 0» = counts only, not tappable. The crop title opens the crop sheet (clients and store), which names no planting. The plantings themselves are on Σήμερα (cut rows) and Φυτά → crop; no element of the board leads there. |
| L4 | Planting → orders it could fill | Missing | Crop sheet from a Σήμερα cut row («Σήμερα κόπηκαν», «Κλούβες, όλες οι καταγεγραμμένες», «Στόχος σεζόν», «Φυτεύσεις») and the planting sheet (fertiliser plan, weather) name no order or client. |
| L5 | Job → harvest | Partial | Job sheet (1 tap from a Σήμερα job card) has the block «Συγκομιδές στα ίδια φυτά από τότε» (for the measured overdue job: «Καμία καταγραφή συγκομιδής από την ημερομηνία της εργασίας.»). Whether its rows open a harvest: unknown (no measured job had harvests after its date). |
| L6 | Harvest → job | Missing | Ιστορικό harvest row «Σπανάκι · Μεγάλος Κάμπος 24 κλούβες Πέμ 19 Νοε, 09:30 Έκοψε: — άγνωστο» is not tappable; the harvest form has no job field. |
| L7 | Harvest → order it fills | Missing | Harvest form: planting, crates, «Ποιος έκοψε», «Πού πήγαν οι κλούβες;» (Αποθήκη / Απευθείας φόρτωση), date/time, note. With «Απευθείας φόρτωση» two free-text fields appear (receiver name, receiver phone); no order or client is chosen. Indirect only: crates cut today are subtracted from the NEXT loads board by crop (after a 12-crate Σπανάκι harvest at 12:30 the tomorrow row went from «Λείπουν 20 · κομμένες σήμερα: 0» to «Λείπουν 8 · κομμένες σήμερα: 12», and the Σήμερα line from 48 to 36). |
| L8 | Order → harvests that filled it | Missing | Dispatch card and customer order row: not tappable; crop sheet shows the store total, not harvests. |
| L9 | Harvest → store | Exists (automatic) | A harvest saved with «Αποθήκη» adds to the store: «Σπανάκι 46 κλούβες» → «Σπανάκι 58 κλούβες» after a 12-crate harvest (links-check2). Σήμερα also says «Στην αποθήκη μπήκαν 12 κλούβες.». No tap leads from the harvest to the store row. A harvest saved without a destination is not counted («Μετρούνται μόνο εγγραφές με προορισμό.»); for the owner the destination is optional. |
| L10 | Store → harvests in it | Partial | Store row (1 tap) opens a sheet with totals only: «Αποθήκη: 46 / Απευθείας φόρτωση: 0 / άγνωστο – παλιά καταγραφή: 0». The harvest rows are in another block of the same tab: «Κλούβες που κόπηκαν, 7 ημέρες» → sheet (1 tap) with date, parcel, crates per harvest. |
| L11 | Store → client it is for | Missing / partial | Store row sheet names no client. The crop sheet opened from the board (Παραγγελίες → crop title, 1 tap) shows the clients who ordered that crop for the board's day and «Στην αποθήκη: 46», so both are on one sheet, per crop, without an allocation. |
| L12 | Store → dispatch (load) | Exists | Παραγγελίες → board crop title (1 tap) → «Φορτώθηκε» next to a client (1 tap): the store row becomes «Σπανάκι 38 κλούβες · φορτώθηκαν 8» and the button «Φορτώθηκε · αναίρεση» (scenario O8, 07:00). Only for the board's day: before 12:00 today, from 12:00 tomorrow. |
| L13 | Dispatch list → load state | Missing | After marking Πελάτης Α's 8 Σπανάκι as loaded, the «Αποστολή ανά πελάτη» card still reads «Πελάτης Α Σπανάκι: 8 Ρόκα: 2½ σε αναμονή = 10½ κλούβες» (no mark). The dispatch cards are not tappable. |
| L14 | Dispatch → delivery | Missing | Looked at: dispatch section buttons «‹» «Σήμερα» «Αύριο» «›» «Αντιγραφή για οδηγό»; crop sheet («Φορτώθηκε», «Αντιγραφή κειμένου»); customer page; harvest form. No word or button for delivered (searched the tab text for Στάλθηκε/Παραδόθηκε/Απεστάλη/παράδοση: none). |
| L15 | Order/dispatch → client | Partial | Client names are shown (dispatch card, crop sheet rows «Πελάτης Α 8 κλούβες») but not tappable; the client page is reached only through Παραγγελίες → «Πελάτες» → client. |
| L16 | Client → orders | Partial | Πελάτες → client (2 taps from the tab) → «Παραγγελίες»: lists orders typed on that page. For the six Demo clients the page says «Δεν υπάρχουν παραγγελίες.» while the list row says «Αυτή την εβδομάδα: 70½ κλούβες» and the dispatch shows their crates (bugs.md B2). |
| L17 | Client → dispatch / loads | Missing | Customer page buttons: «Επιστροφή», the phone number (tel: link), 17 crop chips, «Αποθήκευση». No link to the dispatch or loads. |
| L18 | Dispatch / orders → client statement | Missing | Ταμείο has no client; the customer page has no amounts; no statement screen found under Άλλα (rows: Αρχείο ψεκασμών, Αποθήκη, Προβολή εργάτη, Ταμείο, Εργάτες, Εβδομαδιαία αναφορά, Φωτογραφίες, Πληροφορίες, Ρυθμίσεις). |
| L19 | Client statement → orders | Missing | (no statement exists) |
| L20 | Σήμερα → loads → crop clients | Exists | Σήμερα loads line «Για αύριο λείπουν 48…» (1 tap) → sheet «Αύριο φεύγουν» → crop title (1 tap) → «Ποιος παραγγέλνει» with «Φορτώθηκε» per client. |
| L21 | Job card → field / planting | Exists | Job sheet «Φυτά και χωράφια» row «Πράσο Ανατολικό» (1 tap) opens the planting sheet «Ανατολικό» (fertiliser plan, weather). |

## Counts

21 pairs: exists 4 (L9 automatic, L12, L20, L21) · partial 6 (L3, L5, L10, L11, L15, L16) · missing 11 (L1, L2, L4, L6, L7, L8, L13, L14, L17, L18, L19). L7 has an indirect effect (crates cut today lower the next loads board by crop) but no link.
