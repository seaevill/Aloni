# Aloni voice guide: speak like a person, not a table (2026-12-01)

Status: **proposal, docs only (queue item dl-1, step 1).** No screen, no `el/tr/en/hi.json` file is changed by this document. Nothing here is applied until Bora approves it; then screen by screen (§6), each shown to him first (`docs/design/v2/PLAN.md` §7 rule 8).

Why: Bora, 2026-12-01 (chat): «uygulamanın genel dili insan dili gibi değil çok yapay … Bugün kesime hazır demek başka, bugün kesilmesi gerekli bitkiler başka … bugünkü kasa? yani çok yapay bir dil … Bugün Pachi'deki tarlanızdan 2 kasa ıspanak, Megara bölgesinden 4 kasa roka hasat edildi. İşçileriniz bu 2 kasayı transfer, kalan 4 kasayı da depoya … tüm alanlara entegre etmemiz lazım … çiftçi bu ne bu nedir diye keşfedene kadar uygulamadan sıkılır».

Sources read for this guide: `docs/i18n/glossary-el.md`, `docs/design/v2/PLAN.md`, `app/src/i18n/{el,ui.el,tr,ui.tr}.json`, `app/src/db/schema.ts`, `app/src/summary/today.ts`, `app/src/stock/*`, `app/src/ui/{Today,LoadsBoard,Orders}.tsx`, `app/src/worker/jobs.ts`. Everything quoted as «now» is the text on `main` today (2026-12-01). Field and crop names are the Demo farm's (fictional).

**Vocabulary rule used below.** Domain nouns (the things the grower manages: κλούβα, αποθήκη, αναμονή, φύτευση …) must be in the glossary. If a new domain word is needed it is NOT used silently: it is listed in «Terms for Bora» at the end, and the text avoids it until he answers. Ordinary verbs and linking words (κόπηκαν, γράψατε, ξέρουμε …) follow the wording the app already uses.

## 1. Principles

1. **Say what it is, and where it comes from: number + thing + place or time.** «Σήμερα κόπηκαν 6 κλούβες από το Λάκκα», not «Κλούβες σήμερα: 6». Turkish: «Bugün Λάκκα adlı tarladan 6 kasa kesildi», not «Bugünkü kasa: 6».
2. **Polite plural, always.** Greek «εσείς» (glossary); Turkish «siz» («yazın», «ekleyin»). Never «σου / sen» (today `ui.onb.*` uses «σου» and «Senin Aloni'n»).
3. **A sentence beats a label when there is room.** Keep labels for buttons, tabs and table headers (nouns, glossary). A number with a label gets a short sentence under it or an (i) (§4). At 375 px: one line of about 40 characters, cards at most two lines; the long version goes behind (i).
4. **One word, one meaning.** The app knows four different things; each gets its own words and the words are never swapped:
   - **no waiting period** (el «Χωρίς αναμονή», tr «Bekleme süresi yok»): the spray records and the signed label show no waiting period running. It does NOT mean ripe: the app does not know ripeness. Never «hazır / έτοιμο / ready».
   - **needed today** (el «χρειάζονται», tr «lazım»): ordered for the day and not yet covered by crates cut. Comes from orders, never from the plant.
   - **cut** (el «κόπηκαν», tr «kesildi»): a harvest record exists. **loaded** («φορτώθηκαν», «yüklendi»): the crates left on a vehicle. **in the store** («στην αποθήκη», «depoda»): cut with destination store, minus loaded.
   - **ordered** («παραγγέλθηκαν», «sipariş edildi») is not **cut**.
   Turkish fixed words: tarla (never «parsel»), kasa, ilaçlama (never «püskürtme»), işçi (never «çalışan»), ekim, depo; «hasat» for the harvest record and season, «kesim / kesildi» for crates cut.
5. **Never sound sure where the data is missing.** Keep «άγνωστο / bilinmiyor» and say why: «δεν γράφτηκε προορισμός», «δεν διαβάζεται ο αριθμός». «Not written» is not «0» («Σήμερα δεν έχει γραφτεί κοπή», not «0 κλούβες»). Say what the app did with it: «δεν το μετρήσαμε».
6. **Name who and what.** «Γράψατε», «γράφτηκε», «ο Νίκος ψέκασε». The app speaks as «we» only for what it did or does not know («δεν ξέρουμε», «δεν το προσθέσαμε»), as `ui.target.nodata.why` already does.
7. **No advice, no verdicts** (CLAUDE.md safety rules 1–3; glossary «never promise safety»). No dose, no shortened wait, no disease from weather, no «ασφαλές», no «ώριμο / σωστό / καλό / πρέπει» unless a signed rule or an order says it. An (i) explains what a number counts; it never says what to do. Safety texts (re-entry, waiting periods; hi shown with Greek) change last, with the agronomist's and the Hindi check.
8. **Numbers with units, Greek format:** «0,6 στρ.», «1.250», number + NBSP + unit, «Δευ 16 Νοε», 24 h. Singular and plural always («1 κλούβα», «2 κλούβες», `plural.ts`). Crates are whole numbers.
9. **Same meaning in el, tr and en.** Translate the sentence, not the words. English follows the Greek meaning; Hindi (worker screens only) is untouched by this guide.
10. **Short.** If a sentence needs «,» three times, split it. If it needs a table to be understood, it belongs behind (i).

## 2. Before / after (36 real strings)

Greek is checked against `glossary-el.md` and its banned list (no «ασφαλ», «προσφορ», «αγροτεμαχ» …). «{n}» marks a placeholder that stays. Keys are in `el.json` / `ui.el.json` / `tr.json` / `ui.tr.json`. «=» means unchanged on purpose. **Bold** rows are the five that matter most.

| # | key | now (el) | proposed (el) | now (tr) | proposed (tr) | why |
|---|---|---|---|---|---|---|
| 1 | `ui.today.forCut` | Για κοπή σήμερα | = (glossary wording, 4 tests pin it) + new line `ui.today.forCut.note`: «Χωρίς αναμονή. Αν είναι ώριμες, δεν το ξέρουμε.» | Bugün kesime hazır | Bekleme süresi olmayanlar + «Olgun olup olmadığını bilmiyoruz.» | **Bora's first example.** «Hazır» says ripe; the app only knows «no waiting period». |
| 2 | `ui.today.holdUnknown` | {n} σε αναμονή ή άγνωστο | {n} φυτεύσεις σε αναμονή ή με άγνωστη αναμονή | {n} beklemede veya bilinmiyor | {n} ekimde bekleme sürüyor ya da bekleme süresi bilinmiyor | says what is counted (plantings) and both reasons |
| 3 | `ui.today.cut7` | Κλούβες 7 ημ. | Κλούβες που κόπηκαν, 7 ημέρες | Kasa, 7 gün | Son 7 günde kesilen kasa | **«Kasa, 7 gün» reads as a table header.** Thing + verb + time; no abbreviation |
| 4 | `ui.today.loggedOnly` | μόνο όσες καταγράφηκαν | Μετράμε μόνο όσα γράψατε | yalnız kaydedilenler | Yalnız sizin yazdıklarınız sayılır | says whose records, and who counts |
| 5 | `loads.line.missing` | {when}: λείπουν {n} | Για σήμερα λείπουν {n} κλούβες από τις παραγγελίες (αύριο: «Για αύριο …») | {when}: {n} eksik | Bugünkü siparişler için {n} kasa eksik (yarın: «Yarınki …») | **«Λείπουν 4» of what?** Now it says crates and orders. Keys `when.today/tomorrow` become «σήμερα / αύριο» |
| 6 | `loads.line.ok` | {when}: καλύπτεται | Για σήμερα οι παραγγελίες καλύπτονται | {when}: karşılanıyor | Bugünkü siparişlerin hepsi karşılanıyor | a full sentence with its subject |
| 7 | `today.who.none` | Δεν έχει καταγραφεί τίποτα σήμερα. | Σήμερα δεν έχει γραφτεί ούτε κοπή ούτε ψεκασμός. | Bugün henüz kayıt yok. | Bugün henüz ne kesim ne ilaçlama yazıldı. | names the two kinds of record it looked for |
| 8 | `ui.sheet.crop.today` | Κλούβες σήμερα | Σήμερα κόπηκαν | Bugünkü kasa | Bugün kesilen kasa | **«Bugünkü kasa?»** (Bora). Value line then reads «Σήμερα κόπηκαν · 6 κλούβες» |
| 9 | `ui.sheet.crop.today.none` | άγνωστο: δεν έχει καταγραφεί συγκομιδή σήμερα | άγνωστο: σήμερα δεν έχει γραφτεί κοπή | bilinmiyor: bugün hasat kaydı yok | bilinmiyor: bugün hiç kesim yazılmamış | keeps «άγνωστο», plain verb |
| 10 | `ui.sheet.crates.none` | Άγνωστο: δεν έχει καταγραφεί συγκομιδή σε αυτό το διάστημα. Το σύνολο δεν είναι μηδέν, είναι άγνωστο. | Σε αυτές τις ημέρες δεν γράφτηκε καμία κοπή, άρα δεν ξέρουμε πόσες κλούβες κόπηκαν. Δεν είναι μηδέν. | Bilinmiyor: bu aralıkta hasat kaydı yok. Toplam sıfır değil, bilinmiyor. | Bu günlerde hiç kesim yazılmamış; kaç kasa kesildiğini bilmiyoruz. Bu, sıfır demek değil. | same rule, said the way one says it |
| 11 | `ui.sheet.cut.free.why` | Η ετικέτα που έχει καταγραφεί και υπογραφεί δείχνει ότι η αναμονή έχει περάσει. | Σύμφωνα με την υπογεγραμμένη ετικέτα, η αναμονή έχει περάσει. Αν είναι ώριμες, δεν το ξέρουμε. | Kayıtlı ve imzalı etiket, bekleme süresinin geçtiğini gösteriyor. | İmzalı etikete göre bekleme süresi geçti. Olgun olup olmadığını bilmiyoruz. | source first, then the limit of what is known |
| 12 | `ui.sheet.cut.unknown.why` | Λείπει υπογεγραμμένη ετικέτα ή τιμή αναμονής. Δεν μετράει ως ελεύθερο. | Δεν ξέρουμε πόση αναμονή έχει: λείπει υπογεγραμμένη ετικέτα. Γι' αυτό δεν το μετράμε ανάμεσα στα ελεύθερα. | İmzalı etiket ya da bekleme değeri eksik. Serbest sayılmaz. | Bekleme süresini bilmiyoruz: imzalı etiket eksik. Bu yüzden «bekleme süresi olmayanlar» arasında saymıyoruz. | cause, then consequence |
| 13 | `orders.line.free` | Έτοιμες για κοπή: {n} φυτεύσεις · κόπηκαν σε 7 ημέρες: {c} κλούβες | Σε {n} φυτεύσεις δεν τρέχει αναμονή. Τις τελευταίες 7 ημέρες κόπηκαν {c} κλούβες. | Kesime hazır: {n} ekim · 7 günde kesilen: {c} kasa | {n} ekimde bekleme yok. Son 7 günde {c} kasa kesildi. | **«Kesime hazır» again, on Παραγγελίες** |
| 14 | `orders.line.week` | Αυτή την εβδομάδα: {a} κλούβες · προηγούμενη: {b} | Αυτή την εβδομάδα παραγγέλθηκαν {a} κλούβες· την προηγούμενη {b}. | Bu hafta: {a} kasa · geçen hafta: {b} | Bu hafta {a} kasa sipariş edildi; geçen hafta {b}. | it says ORDERED, not cut (principle 4) |
| 15 | `tomorrow.line` | Παραγγελία: {o} · κομμένες σήμερα: {c} | Παραγγέλθηκαν {o} κλούβες· σήμερα κόπηκαν {c}. | Sipariş: {o} · bugün kesilen: {c} | {o} kasa sipariş var; bugün {c} kasa kesildi. | two facts, two verbs |
| 16 | `tomorrow.supply` | Έτοιμες φυτεύσεις: {free} · σε αναμονή (δεν μετρούν): {held} · άγνωστες (δεν μετρούν): {unknown} | Χωρίς αναμονή: {free} φυτεύσεις. Δεν τις μετράμε: {held} σε αναμονή και {unknown} με άγνωστη αναμονή. | Hazır ekim: {free} · beklemede (sayılmaz): {held} · bilinmeyen (sayılmaz): {unknown} | Bekleme süresi olmayan: {free} ekim. Saymadıklarımız: {held} beklemede, {unknown} bekleme süresi bilinmeyen. | no «έτοιμες», and the «δεν μετρούν» becomes who does not count |
| 17 | `ui.tom.store.none` | Στην αποθήκη: άγνωστο – δεν υπάρχει καταγραφή με προορισμό αποθήκη | Στην αποθήκη: άγνωστο. Δεν έχει γραφτεί κοπή με προορισμό την αποθήκη. | Depoda: bilinmiyor – depoya yazılmış kayıt yok | Depoda kaç kasa olduğunu bilmiyoruz: depoya giden bir kesim yazılmamış. | the dash chain becomes two sentences |
| 18 | `ui.tom.old` | Παλιές εγγραφές χωρίς προορισμό: {n} (δεν προστίθενται) | Για {n} παλιές κοπές δεν γράφτηκε προορισμός· δεν τις προσθέσαμε στην αποθήκη. | Gideceği yeri yazılmamış eski kayıtlar: {n} (eklenmedi) | {n} eski kesimde gideceği yer yazılmamış; depoya eklemedik. | the model for missing data (Bora's «για 1 συγκομιδή δεν γράφτηκε προορισμός») |
| 19 | `ui.store.title` | Συγκομιδή στην αποθήκη | Κλούβες στην αποθήκη | Depodaki hasat | Depodaki kasalar | a harvest is an event; what stands in the store is crates |
| 20 | `ui.store.age` | {n} ημ. στην αποθήκη | στην αποθήκη εδώ και {n} ημέρες (n = 1: «εδώ και 1 ημέρα») | depoda {n} gün | {n} gündür depoda | spoken, no abbreviation |
| 21 | `ui.crop.status.cut` | Για κοπή: {n} από {m} φυτεύσεις | Σε {n} από τις {m} φυτεύσεις δεν τρέχει αναμονή | Kesime hazır: {m} ekimden {n} | {m} ekimin {n} tanesinde bekleme yok | crop page; same fix as #1 and #13 |
| 22 | `ui.crop.status.unknown` | Άγνωστη αναμονή: {n} | Σε {n} φυτεύσεις η αναμονή είναι άγνωστη | Bekleme süresi bilinmiyor: {n} | {n} ekimde bekleme süresi bilinmiyor | label becomes a sentence with a subject |
| 23 | `ui.cut.none` | Δεν υπάρχει καταγραφή κοπής σε αυτό το χωράφι. | Σε αυτό το χωράφι δεν έχει γραφτεί ακόμα καμία κοπή. | Bu tarlada kayıtlı kesim yok. | Bu tarlada henüz kesim yazılmadı. | parcel page; «ακόμα» invites the first entry |
| 24 | `harvest.empty` | Δεν υπάρχουν συγκομιδές ακόμα. | Δεν έχει γραφτεί ακόμα καμία συγκομιδή. Όταν κόψετε, πατήστε «Καταγραφή συγκομιδής». | Henüz hasat yok. | Henüz hasat yazılmadı. Kesim yapınca «Hasat kaydet»e basın. | empty state = what is empty + what to press |
| 25 | `harvest.blocked.unknown` | Η συγκομιδή είναι μπλοκαρισμένη: άγνωστη αναμονή. Καταχωρίστε την αναμονή από την ετικέτα στον ψεκασμό. | Η συγκομιδή είναι μπλοκαρισμένη γιατί δεν ξέρουμε την αναμονή του ψεκασμού. Γράψτε την από την ετικέτα, στον ψεκασμό. | Hasat engelli: bekleme süresi bilinmiyor. İlaçlamada etiketteki bekleme süresini girin. | Hasat engelli, çünkü ilaçlamanın bekleme süresini bilmiyoruz. Süreyi etiketten ilaçlama kaydına yazın. | error = cause + the one step. Safety text: block stays, wording last (principle 7) |
| 26 | `harvest.error.crates` | Γράψτε ακέραιο αριθμό κλουβών, π.χ. 12. | Γράψτε πόσες κλούβες κόπηκαν, με ολόκληρο αριθμό, π.χ. 12. | Kasa sayısını tam sayı yazın, örn. 12. | Kaç kasa kesildiğini tam sayıyla yazın, örn. 12. | error in the words of the question |
| 27 | `ui.sheet.notfound.body` | Αυτή η σελίδα δεν υπάρχει πια ή λείπουν τα δεδομένα της. | Δεν βρήκαμε αυτή τη σελίδα. Μπορεί να έχει σβηστεί ή να μην έχουν φορτώσει ακόμα τα στοιχεία της. | Bu sayfa artık yok ya da verileri eksik. | Bu sayfayı bulamadık. Silinmiş olabilir ya da bilgileri henüz yüklenmemiş olabilir. | error without blame |
| 28 | `worker.jobs` | Σημερινές δουλειές | Οι δουλειές μου σήμερα | Bugünkü işler | Bugün yapacaklarım | worker screen: «mine» (PLAN §4 «Οι δουλειές μου») |
| 29 | `worker.noJobs` | Δεν υπάρχουν δουλειές για σήμερα. | Σήμερα δεν σας έχει ανατεθεί καμία δουλειά. | Bugün iş yok. | Bugün size atanmış iş yok. | (not «δεν έχετε δουλειά»: that reads as unemployed) |
| 30 | `worker.committed` | Θα καταγραφεί σε 10″. | Θα γραφτεί σε 10 δευτερόλεπτα. Μπορείτε ακόμα να το αναιρέσετε. | 10 saniye içinde kaydedilecek. | 10 saniye sonra yazılacak; o zamana kadar geri alabilirsiniz. | the toast has an «Αναίρεση» button: say so |
| 31 | `worker.lock.unknown` | Άγνωστο διάστημα επανεισόδου σε αυτό το χωράφι: μην μπείτε μέχρι να το καταχωρίσει ο υπεύθυνος. | = Greek unchanged (safety text, hi shown with it) | Bu tarlada tarlaya giriş süresi bilinmiyor: sorumlu girene kadar girmeyin. | Bu tarlaya ne zaman girilebileceği bilinmiyor: sorumlu süreyi girene kadar girmeyin. | only the Turkish «tarlada tarlaya» repeat is fixed |
| 32 | `worker.observe.parcel` | Χωράφι | = | Parsel | Tarla | one word for one thing (principle 4); tr only |
| 33 | `worker.kind.spray` | Ψεκασμός | = | Püskürtme | İlaçlama | same; the app says «ilaçlama» everywhere else; tr only |
| 34 | `ui.onb.1.body` | Ένα μέρος για τα χωράφια, τις καλλιέργειες και τις κλούβες σου. … | Ένα μέρος για τα χωράφια, τις καλλιέργειες και τις κλούβες σας. Δουλεύει και χωρίς σήμα. | Tarlaların, ürünlerin ve kasaların için tek yer. … | Tarlalarınız, ürünleriniz ve kasalarınız için tek yer. Sinyal olmadan da çalışır. | «εσείς» / «siz» (principle 2) |
| 35 | `ui.onb.3.head` | Η εφαρμογή προτείνει· εσύ αποφασίζεις | Η εφαρμογή προτείνει· εσείς αποφασίζετε | Uygulama önerir; karar senin | Uygulama önerir; karar sizin | polite form only; the meaning is CLAUDE.md's «the app suggests, never chooses» |
| 36 | `ui.onb.2.head` | Κτήμα επίδειξης = φανταστικά στοιχεία | = | Deneme çiftliği = hayali veriler | Demo çiftlik = hayali veriler | glossary: «επίδειξη» is demo, «δοκιμαστικό» is banned; tr «deneme» says «trial» |

**Already good, copy this tone:** `ui.dest.title` «Πού πήγαν οι κλούβες;» / «Kasalar nereye gitti?» (a question the grower would ask), `worker.queued` «Αποθηκεύτηκε στο τηλέφωνο. Θα σταλεί όταν συνδεθεί λογαριασμός.», `worker.fixed` «Το προϊόν και η δόση ορίζονται από τον υπεύθυνο. Δεν αλλάζουν εδώ.».

Applied 2026-12-01 (dl-1, PR 1 of §6): rows 1–6 on Σήμερα and Παραγγελίες, el + tr + en. English follows the Greek meaning: `ui.today.forCut.note` «No waiting period. We don’t know if they are ripe.», `ui.today.cut7` «Crates cut, 7 days», `ui.today.loggedOnly` «We count only what you wrote down», loads line «{n} crates are missing for today’s orders» / «All of today’s orders are covered». Singular forms (principle 8): `ui.today.holdUnknown.one/.other`, `loads.line.missing.one/.other` («Για σήμερα λείπει 1 κλούβα από τις παραγγελίες»).

Applied 2026-12-01 (dl-1, PR 2 of §6): rows 7–12 (the empty «who» line and the Σήμερα sheets), el + tr + en, hi untouched. English: «Neither a cut nor a spraying has been written today.», «Crates cut today», «unknown: nothing cut has been written today», «No cut was written on these days, so we don’t know how many crates were cut. This is not zero.», «According to the signed label, the waiting period is over. We don’t know if they are ripe.», «We don’t know how long the wait is: a signed label is missing. That is why we don’t count it among those with no waiting period.» Row 8: only the fact name changed; the value stays the bare number. The held-count pill got a 4 px vertical padding instead of the 8 px, so it no longer touches the card edge and the row stays 56 px.

Notes. Row 1: Greek heading stays («Για κοπή σήμερα» is the glossary's own safe wording); the confusion was the Turkish «kesime hazır». Rows 5–6 need the day word as a key (`loads.day.today/tomorrow`). Rows 2, 13, 21, 22, 36 need `one/other` forms for n = 1.

## 3. «Τι έγινε σήμερα» / «Bugün ne oldu»

A short paragraph at the top of the day's records, built **only** from rows the phone already holds. It never estimates, never adds advice, never states waiting or re-entry dates (those stay in their own lines with their own signed-label rules). If a fact is missing the sentence says so, once, and does not guess. «Today» is the Athens calendar day (`dayOf`, `todaySummary`).

Fields used (schema: `job_harvest`, `job_spray`, `jobs`, `plantings`, `crops`, `parcels`, `workers`, `products`): **harvest** `harvested_at`, `crates_str` (exact as typed; unreadable = unknown), `planting_id` → `plantings.crop_id` → crop name, `plantings.parcel_id` → parcel name, `destination` (`store` / `direct`; empty = unknown, or this phone's saved answer), `cut_by` (else `jobs.worker_id`) → worker name, `deleted_at` (skip). **Loaded** (`store_out`, phone-local): `day`, `slug`, `crates`. **Spray** `sprayed_at`, `applicator_id`, `product_id`, job → `job_plantings` → parcel. **Job** `kind`, `status` (`planned / done / skipped`), `planned_for`, `done_at`, `worker_id`, `skip_reason` (`rain / wind / no_product / other`).

**P1, everything known.**
- el: «Σήμερα κόπηκαν 6 κλούβες: 2 σπανάκι από το χωράφι Μεγάλος Κάμπος και 4 ρόκα από το χωράφι Λάκκα. Οι 2 μπήκαν στην αποθήκη και οι 4 φορτώθηκαν απευθείας.»
- tr: «Bugün 6 kasa kesildi: Μεγάλος Κάμπος adlı tarladan 2 kasa ıspanak, Λάκκα adlı tarladan 4 kasa roka. 2 kasa depoya girdi, 4 kasa doğrudan yüklendi.»
- Sentence 1: `harvested_at` = today, `crates_str` summed per crop and parcel, crop and parcel names. Sentence 2: `destination` (`store` → «μπήκαν στην αποθήκη», `direct` → «φορτώθηκαν απευθείας»).

**P2, who cut.**
- el: «Ο Νίκος έκοψε 3 κλούβες ρόκα στο χωράφι Πευκάκια και η Ελένη 2 κλούβες σπανάκι στο χωράφι Ανατολικό.»
- tr: «Πευκάκια adlı tarlada Νίκος 3 kasa roka, Ανατολικό adlı tarlada Ελένη 2 kasa ıspanak kesti.»
- Fields: `cut_by` / `jobs.worker_id` → worker, `crates_str`, crop, parcel. No worker on a record: «Για 1 κοπή δεν γράφτηκε ποιος την έκανε.» / «1 kesimde kimin yaptığı yazılmamış.»

**P3, missing data (nothing guessed).**
- el: «Σήμερα κόπηκαν 5 κλούβες ρόκα από το χωράφι Λάκκα. Οι 3 μπήκαν στην αποθήκη. Για 1 συγκομιδή (2 κλούβες) δεν γράφτηκε προορισμός, οπότε δεν ξέρουμε πού πήγαν. Μία ακόμη καταγραφή έχει αριθμό που δεν διαβάζεται· δεν την προσθέσαμε.»
- tr: «Bugün Λάκκα adlı tarladan 5 kasa roka kesildi. 3 kasa depoya girdi. 1 hasat kaydında (2 kasa) gideceği yer yazılmamış; nereye gittiğini bilmiyoruz. Bir kayıtta da sayı okunamıyor; toplama eklemedik.»
- Fields: `destination` empty and no phone answer → «δεν γράφτηκε προορισμός» (same rule as `doneRecords`: `destination: undefined`); `crates_str` not readable (`parseWhole` unknown) → counted apart, never as 0.

**P4, nothing written today.**
- el: «Σήμερα δεν έχει γραφτεί καμία κοπή. Δεν ξέρουμε αν δεν κόπηκε τίποτα ή αν απλώς δεν το γράψατε. Η τελευταία κοπή που έχετε γράψει είναι από τη Δευ 30 Νοε.»
- tr: «Bugün hiç kesim yazılmadı. Hiçbir şey kesilmediğini mi, yoksa yazılmadığını mı bilmiyoruz. Yazdığınız son kesim 30 Kasım Pazartesi.»
- Fields: no harvest row with `harvested_at` today and no `deleted_at` (unknown, never «0»); last sentence = latest `harvested_at` (left out when there is none).

**P5, jobs and sprays.**
- el: «Σήμερα έγιναν 2 δουλειές: ο Νίκος ψέκασε το χωράφι Πευκάκια με το προϊόν «Δείγμα Α» και η Ελένη το Ανατολικό με το «Δείγμα Β». Μία δουλειά, στο Λάκκα, δεν έγινε: ο εργάτης σημείωσε «Άνεμος». Καθυστερεί 1 δουλειά (2 ημέρες).»
- tr: «Bugün 2 iş yapıldı: Νίκος Πευκάκια adlı tarlayı «Δείγμα Α» ile, Ελένη Ανατολικό adlı tarlayı «Δείγμα Β» ile ilaçladı. Λάκκα adlı tarladaki bir iş yapılmadı: işçi «Rüzgâr» yazdı. 1 iş gecikmiş (2 gün).»
- Fields: `jobs.status = done` and `done_at` today; spray `applicator_id`, `product_id` (Demo product names are placeholders), job parcel; `status = skipped` + `skip_reason` (wind → «Άνεμος»); `status = planned` and `planned_for` < today → late days. No dose, no waiting date, no «ασφαλές».

## 4. Explanations behind (i)

One tap on a small (i) next to a number opens one or two sentences. They say what the number counts and what it leaves out; never what to do. (One-line (i) per number; the long reasons stay in the sheets.)

| # | where | el | tr |
|---|---|---|---|
| 1 | Σήμερα · «Κλούβες που κόπηκαν, 7 ημέρες» | Οι κλούβες που γράψατε ως κομμένες τις τελευταίες 7 ημέρες, με τη σημερινή. Αν μια μέρα δεν γράφτηκε τίποτα, δεν τη μετράμε ως μηδέν. | Son 7 günde kesildi diye yazdığınız kasalar, bugün dahil. Bir gün hiçbir şey yazılmadıysa onu sıfır saymıyoruz. |
| 2 | Σήμερα · «Για κοπή σήμερα» | Εδώ είναι οι φυτεύσεις όπου δεν τρέχει αναμονή, σύμφωνα με τους ψεκασμούς και την υπογεγραμμένη ετικέτα. Αν είναι ώριμες, δεν το ξέρουμε· αυτό το κρίνετε εσείς. | Burada kayıtlara ve imzalı etikete göre bekleme süresi sürmeyen ekimler var. Olgun olup olmadığını bilmiyoruz; onu siz değerlendirirsiniz. |
| 3 | Σήμερα · «{n} φυτεύσεις σε αναμονή ή με άγνωστη αναμονή» | Ψεκάστηκαν και η αναμονή τρέχει, ή λείπει υπογεγραμμένη ετικέτα και δεν ξέρουμε πόση αναμονή έχουν. Δεν τις μετράμε στις ελεύθερες. | İlaçlandılar ve bekleme sürüyor, ya da imzalı etiket yok ve ne kadar bekleme gerektiğini bilmiyoruz. Bunları serbest saymıyoruz. |
| 4 | Σήμερα · «Για σήμερα λείπουν {n} κλούβες από τις παραγγελίες» | Πόσες κλούβες έχουν παραγγελθεί για αυτή την ημέρα και δεν καλύπτονται από όσες κόπηκαν σήμερα. Μέχρι τις 12:00 δείχνει τη σημερινή ημέρα, μετά την αυριανή. Ό,τι είναι σε αναμονή δεν μπαίνει στον υπολογισμό. | Bu gün için sipariş edilip bugün kesilenlerle karşılanmayan kasa sayısı. Saat 12:00'ye kadar bugünü, sonra yarını gösterir. Beklemede olanlar hesaba girmez. |
| 5 | Παραγγελίες · «Στην αποθήκη» | Κλούβες που γράψατε ότι πήγαν στην αποθήκη, μείον όσες σημειώσατε ως «Φορτώθηκε». Παλιές κοπές χωρίς προορισμό δεν μπαίνουν. | Depoya gitti diye yazdığınız kasalar, «Yüklendi» işaretlediklerinizi çıkarınca kalan. Gideceği yeri yazılmamış eski kesimler eklenmez. |
| 6 | Παραγγελίες · «Αυτή την εβδομάδα παραγγέλθηκαν {a} κλούβες» | Κλούβες που έχουν παραγγελθεί, από το αντίγραφο της εφαρμογής Κλούβες. Δεν είναι κλούβες που κόπηκαν και δεν είναι πρόβλεψη παραγωγής. | Klouves yedeğindeki sipariş edilen kasalar. Kesilen kasa değildir, üretim tahmini de değildir. |
| 7 | Παραγγελίες · «Αντιστοίχιση ({n})» | Το Κλούβες γράφει τα προϊόντα με δικά του ονόματα. Εδώ λέτε σε ποια καλλιέργεια αντιστοιχεί το καθένα· όσα δεν αντιστοιχίστηκαν δεν μετριούνται. | Klouves ürünleri kendi adlarıyla yazar. Burada her birinin hangi ürüne denk geldiğini söylersiniz; eşleşmeyenler sayılmaz. |
| 8 | Σήμερα και Παραγγελίες · «Αποθήκη / Απευθείας φόρτωση / Φορτώθηκε» | «Αποθήκη»: κόπηκε και μπήκε στην αποθήκη. «Απευθείας φόρτωση»: φορτώθηκε κατευθείαν, χωρίς να μπει στην αποθήκη. «Φορτώθηκε»: βγήκε από την αποθήκη για έναν πελάτη. | «Depo»: kesilip depoya girdi. «Doğrudan yükleme»: doğrudan araca gitti. «Yüklendi»: depodan bir müşteri için çıktı. |

(Row 4 follows the board code: ordered for the day against crates cut today, held plantings never count as supply. Row 8 follows `destination-words.ts` and `store-out.ts`.)

## 5. First-run tour (5 cards, replaces the 3 of `ui.onb.*`)

Facts only: what the app keeps and what it will not do. No promise about yield, saving or profit.

1. **el** «Το ημερολόγιο του κτήματός σας» · Χωράφια, φυτεύσεις, ψεκασμοί, κοπές και δουλειές των εργατών, σε ένα μέρος. Δουλεύει και χωρίς σήμα. — **tr** «Çiftliğinizin defteri» · Tarlalar, ekimler, ilaçlamalar, kesimler ve işçilerin işleri tek yerde. Sinyal olmadan da çalışır.
2. **el** «Γράφετε ό,τι γίνεται» · Όταν κόψετε, γράφετε πόσες κλούβες και πού πήγαν: στην αποθήκη ή απευθείας φόρτωση. Έτσι η σελίδα «Σήμερα» μπορεί να σας πει τι έγινε. — **tr** «Olanı yazarsınız» · Kesince kaç kasa olduğunu ve nereye gittiğini yazarsınız: depoya mı, doğrudan yüklemeye mi. «Bugün» sayfası ne olduğunu böyle anlatabilir.
3. **el** «Η αναμονή μετράει» · Μετά από έναν ψεκασμό, η εφαρμογή δείχνει την αναμονή από την υπογεγραμμένη ετικέτα. Αν λείπει, γράφει «άγνωστο» και δεν τη μαντεύει. — **tr** «Bekleme süresi sayılır» · İlaçlamadan sonra uygulama, imzalı etiketteki bekleme süresini gösterir. Eksikse «bilinmiyor» yazar, tahmin etmez.
4. **el** «Εσείς αποφασίζετε» · Η εφαρμογή δεν διαλέγει προϊόν ή δόση και δεν κόβει ποτέ μια αναμονή. Πατήστε το (i) δίπλα σε έναν αριθμό για να δείτε τι μετράει. — **tr** «Karar sizin» · Uygulama ilaç ya da doz seçmez, bekleme süresini asla kısaltmaz. Bir sayının yanındaki (i)'ye basınca ne saydığını görürsünüz.
5. **el** «Δοκιμάστε με την επίδειξη» · Το κτήμα επίδειξης έχει φανταστικά στοιχεία και δεν αγγίζει τα δικά σας. Μπορείτε να το δείτε πριν βάλετε το πρώτο σας χωράφι. — **tr** «Demo ile deneyin» · Demo çiftlik hayali verilerdir ve sizinkilere dokunmaz. İlk tarlanızı eklemeden önce onu gezebilirsiniz.

Buttons stay as now: «Επόμενο / Ξεκινάμε / Παράλειψη» («İleri / Başlayalım / Geç»).

## 6. Rollout plan

Order: the screens Bora named first. **One PR per screen, each at most 450 changed lines** (`scripts/pr-size.sh`); red test first (the new string), el + tr + en together (hi untouched), glossary test green, then shown to Bora as a preview before merge. Nothing starts before he answers «Terms for Bora».

| PR | Screen | Keys (§2 rows) | Tests that pin the current text (change with the PR) |
|---|---|---|---|
| 1 | Σήμερα: Κοπή block, 7-day tile, loads line | 1–6 | `e2e/today-v2.spec.ts`, `e2e/today-cut-block.spec.ts`, `e2e/today-cut7-label.spec.ts`, `e2e/ds-gallery.spec.ts` («Κλούβες 7 ημ.», «▼ λείπουν 20 κλούβες»), `e2e/dv-10-loads-line.spec.ts` (regex `^Φεύγουν αύριο: …$`), `e2e/fab-overlap.spec.ts` (title only), `unit/kpi-single-source.test.ts` (comment only); `e2e/today-cards.spec.ts` only checks a digit, no change |
| 2 | Σήμερα: sheets, empty line | 7–12 | `e2e/today-who-empty.spec.ts` (pins «Δεν έχει καταγραφεί τίποτα σήμερα.») |
| 3 | New block «Τι έγινε σήμερα» (§3): pure function + strings | new | new unit test on the function; `e2e/today-who-empty.spec.ts` |
| 4 | Παραγγελίες and store | 13–20 | `e2e/orders.spec.ts` (pins «Αυτή την εβδομάδα: 4 κλούβες · προηγούμενη: 5»). `tomorrow*.spec.ts`, `store-stock.spec.ts`, `unit/tomorrow.test.ts` pin titles and chips (e.g. «Αύριο φεύγουν», «Καλύπτεται»), which this PR leaves alone |
| 5 | The (i) component and the 8 explanations (§4) | new | new e2e (tap opens, closes, focus returns) |
| 6 | Crop and parcel pages | 21–23 | `e2e/crop-page-1.spec.ts`, `e2e/cards-wait.spec.ts`, `e2e/lists-v2.spec.ts`, `e2e/parcels-tiles.spec.ts`, `e2e/spray.spec.ts`, `e2e/today-urgent.spec.ts` (all contain «Άγνωστη αναμονή», which stays in other keys: check each) |
| 7 | Worker screen | 28–33 | none pin the changed Greek (`e2e/demo-practice.spec.ts` mentions «Σημερινές δουλειές» in a comment only; `unit/i18n.test.ts` checks `worker.lock.unknown`, whose Greek stays); safety text last, with hi |
| 8 | Empty states and errors | 24–27 | `e2e/season-target.spec.ts` (pins «ακέραιο αριθμό κλουβών»), `e2e/detail-sheet.spec.ts` (pins «λείπουν τα δεδομένα») |
| 9 | First-run tour (3 → 5 cards) | 34–36 + §5 | `e2e/onboarding.spec.ts` (pins «Το Αλώνι σου» and the card heads); `unit/i18n-keys.test.ts` checks key parity |
| 10 | Turkish pass: tarla / ilaçlama / işçi / «siz» in all `tr` files | tr only | none found: no test pins Turkish text (checked: «Parsel», «Kasa, 7», «Bugünkü kasa» not in `app/tests`) |

Always running and must stay green: `unit/glossary.test.ts` (banned list over all of `el.json`), `unit/i18n-keys.test.ts`, `unit/i18n-glyphs.test.ts`, `unit/i18n.test.ts`.

## Terms for Bora

**Accepted 2026-12-01 under delegation.** Bora answered the open voice-guide question with «tam yetkiye sahipsin» (full authority, chat, 2026-12-01); the sağ kol accepted the principles and every row below on that basis, and the rows are now in `glossary-el.md` (marked «revisable»: Bora can still change any of them). The table stays as the record of what was asked.

Were not in `glossary-el.md`; none was used silently above. The question was yes / change / no; «yes» adds the row to the glossary.

| Greek | Turkish meaning | Where | Note |
|---|---|---|---|
| ώριμες (φυτεύσεις) | olgun | «Αν είναι ώριμες, δεν το ξέρουμε» (§2 rows 1, 11; §4) | used only to say the app does NOT know ripeness |
| χρειάζονται / «Να κοπούν σήμερα» | bugün kesilmesi gereken / lazım | §1 principle 4 | your «kesime hazır ≠ bugün kesilmesi gerekli». Texts above use the sentence «λείπουν {n} κλούβες από τις παραγγελίες»; the short label «Να κοπούν σήμερα» waits for you |
| ελεύθερες (φυτεύσεις) | serbest (bekleme süresi yok) | app already says «ελεύθερη» (`cut.line.free`) | glossary has «Για κοπή σήμερα» only |
| δουλειά / δουλειές | iş | app already says «Δουλειές» (`tasks`) | the glossary has no word for a job |
| προορισμός, απευθείας φόρτωση, Φορτώθηκε | gideceği yer, doğrudan yükleme, yüklendi | already on screen (`ui.done.dest`, `ui.dest.*`, `ui.out.*`) | add as a group: where a harvest went |
| γράφτηκε / γράψατε (spoken «καταγράφηκε») | yazıldı / yazdınız | forms already say «Γράψτε …» | buttons keep «Καταγραφή» |
| αντιστοίχιση | eşleştirme | already on screen (`orders.map.toggle`) | add to glossary |
