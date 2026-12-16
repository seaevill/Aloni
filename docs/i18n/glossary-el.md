# Greek UI glossary and style (αλώνι / Aloni) – 2026-11-17

Source: `docs/team-reviews/2026-11-17/greek-editor.md` (inputs, adopted by Bora's instruction 2026-11-17). The test `app/tests/unit/glossary.test.ts` reads the ```banned block below and checks `el.json`.

## Canonical terms
| EN | Greek | Short (buttons) |
|---|---|---|
| spraying | ψεκασμός | Ψεκασμός |
| plant protection product | φυτοπροστατευτικό (προϊόν) | Σκεύασμα |
| active substance | δραστική ουσία | Δραστική |
| PHI (waiting period) | τελευταία επέμβαση πριν από τη συγκομιδή (label wording) | Αναμονή |
| REI | επανείσοδος στο χωράφι | Επανείσοδος |
| dose | δόση (ανά στρέμμα / 100 L) | Δόση |
| label | ετικέτα | – |
| agronomist's prescription | συνταγή γεωπόνου | Συνταγή |
| agronomist's signature on label values | υπογραφή γεωπόνου («Υπογραφή γεωπόνου: …» / «Χωρίς υπογραφή γεωπόνου») | Υπογραφή |
| label values missing | ΑΠΟΚΛΕΙΣΜΕΝΟ: λείπουν στοιχεία ετικέτας (stronger than «χωρίς υπογραφή») | – |
| parcel (UI) | χωράφι | Χωράφι |
| parcel (official / ΟΣΔΕ only) | αγροτεμάχιο | – |
| farm | κτήμα (official: εκμετάλλευση) | Κτήμα |
| crop | καλλιέργεια | – |
| planting / lot | φύτευση / σπορά (depending on method) | – |
| sowing | σπορά | Σπορά |
| harvest | συγκομιδή (spoken: κοπή) | Κοπή |
| crate | κλούβα, κλούβες | – |
| stremma | στρέμμα | στρ. |
| stock / store | αποθήκη, απόθεμα | Αποθήκη |
| pest / disease | εχθρός / ασθένεια | – |
| leaf wetness | διύγρανση φύλλων | Διύγρανση |
| gust | ριπή | – |
| crates cut with no destination written (op-3 B5) | χωρίς προορισμό («στην αποθήκη: 6 · 30 χωρίς προορισμό») | – |
| an order line whose crop row is missing (op-3 B6) | άγνωστο είδος | – |
| item on an order line (op-3, singular/plural) | είδος / είδη («1 είδος», «2 είδη»), never «προϊόν» | – |
| irrigation / fertilising | άρδευση (spoken: πότισμα) / λίπανση | Πότισμα |
| order / client | παραγγελία / πελάτης | – |
| IACS | ΟΣΔΕ | – |
| worker | εργάτης | – |
| demo data | επίδειξη | Επίδειξη |
| topography class: plain / slope / coast | **Πεδινό** (proposed) / Πλαγιά / **Παραλιακό** (Bora) | – |
| available crates | διαθέσιμες κλούβες | Διαθέσιμα |
| agronomist sheet (tp-13; Bora approved 2026-11-30) | Φύλλο για τον γεωπόνο | – |
| ripe (plantings); only to say the app does NOT know it | ώριμες (φυτεύσεις) – «Αν είναι ώριμες, δεν το ξέρουμε»; never to claim ripeness | – *(Bora 2026-12-01 «tam yetkiye sahipsin» → sağ kol accepted VOICE.md terms; revisable)* |
| needed today / «to be cut today» | χρειάζονται / «Να κοπούν σήμερα» – only from orders (VOICE.md §1 principle 4), never from the plant | – *(Bora 2026-12-01 «tam yetkiye sahipsin» → sağ kol accepted VOICE.md terms; revisable)* |
| free (no waiting period running) | ελεύθερες (φυτεύσεις) – means «Χωρίς αναμονή», not ripe | – *(Bora 2026-12-01 «tam yetkiye sahipsin» → sağ kol accepted VOICE.md terms; revisable)* |
| details (a fold that opens the records behind the sentences) | Αναλυτικά (N) | – *(Bora 2026-12-01 «tam yetkiye sahipsin» → sağ kol accepted for dl-1 PR 3; revisable)* |
| job | δουλειά / δουλειές | – *(Bora 2026-12-01 «tam yetkiye sahipsin» → sağ kol accepted VOICE.md terms; revisable)* |
| destination of a harvest; direct loading; Loaded | προορισμός / απευθείας φόρτωση / Φορτώθηκε | – *(Bora 2026-12-01 «tam yetkiye sahipsin» → sağ kol accepted VOICE.md terms; revisable)* |
| was written / you wrote (spoken «καταγράφηκε») | γράφτηκε / γράψατε – buttons keep «Καταγραφή» | – *(Bora 2026-12-01 «tam yetkiye sahipsin» → sağ kol accepted VOICE.md terms; revisable)* |
| order matching (Κλούβες import) | αντιστοίχιση | – *(Bora 2026-12-01 «tam yetkiye sahipsin» → sağ kol accepted VOICE.md terms; revisable)* |

Source of the op-3 rows (crates cut with no destination, an order line whose crop row is missing, item on an order line): DECISIONS 2026-12-11 (sağ kol, Bora's authority). Bora can change them. «Προϊόν» stays for plant-protection products only.

«Προϊόν» means only a spray or fertiliser, never a crop. The crops tab is «Καλλιέργειες».

## Wording that must never promise safety
No «ασφαλές», «Ασφαλής συγκομιδή» or bare «ΠΧΑ». Use «Αναμονή λήγει {d}», «Για κοπή σήμερα», «σε αναμονή». The abbreviations ΠΧΑ/REI may appear only on an explanation screen, spelled out (keys starting with `why.`). Also in `docs/team-reviews/2026-11-17/legal-privacy.md` §2: the app never claims "safe", "recommended product/dose", "disease present/absent".

## Style
- Address the user as **«εσείς»** (polite plural). Never «εσύ»/«σου» or a singular command («Πάτησε», «Γράψε»): `app/tests/unit/greek-register.test.ts` holds the list of forbidden forms (dt-2a). Buttons use **nouns**: «Αποθήκευση», «Φόρτωση», «Διαγραφή», «Κλείσιμο».
- Dates: short «Δευ 16 Νοε»; long «Δευτέρα 16 Νοεμβρίου 2026» (month in the **genitive**). 24 h clock «06:40».
- Numbers: decimal comma, thousands dot («0,6 στρ.», «1.250»). Percent attached («10%»).
- Units: number + space + unit («12 km/h», «18 °C», «4 mm», «6 ώρ.»). Doses are never rounded.
- Capitalisation: sentence case, no Title Case. No all-caps emphasis (badges excepted): keep diaeresis, no tonos in capitals («ΕΠΙΔΕΙΞΗ»).
- Punctuation: question mark «;», quotes «», final sigma «ς».
- No abbreviations on buttons; in tables with a full stop («στρ.», «εβδ.»). Product names stay as on the label. Chips and sentences spell the day out («5 ημέρες», «1 ημέρα»), ordinals are words («πρώτη κοπή», not «1η»); the only kept short «ημ.» is the unit inside the 56 px waiting ring. `greek-register.test.ts` holds the capital-word and abbreviation lint with its named exceptions (dt-2b).

## Banned patterns (checked against `el.json`)
Format: `regex | scope | reason` (the regex itself must not contain `|`; use lookarounds). Matching ignores case and accents. Scope `*` = every key not starting with `why.`; otherwise a comma-separated list of keys.
```banned
^προϊόντα$ | tab.crops,crops.title | «Προϊόν» is a spray/fertiliser; the crops tab is «Καλλιέργειες»
προϊον | tomorrow.unmapped.one,tomorrow.unmapped.other,orders.unmapped.one,orders.unmapped.other,dispatch.unknownCrop,loads.facts.nodest | order lines say «είδος/είδη», never «προϊόν» (the glossary keeps it for plant-protection products; DECISIONS 2026-12-11)
ασφαλ | * | never promise safety («ασφαλές», «Ασφαλής συγκομιδή»)
(?<![α-ω])πχα(?![α-ω]) | * | bare «ΠΧΑ»: use «Αναμονή λήγει {d}» / «σε αναμονή»
προσφορ | * | read as "discount": use «Διαθέσιμες κλούβες»
αγροτεμαχ | * | official/ΟΣΔΕ contexts only; UI says «χωράφι»
αγροκτημα | * | use «κτήμα»
δοκιμαστικ | * | «Δοκιμαστικό» = test station; use «επίδειξη»
εγκεκριμ | labeluse.status.blocked,labeluse.status.unsigned,labeluse.status.changed,labeluse.status.signed,signoff.record,signoff.note,signoff.on,signoff.saved | «Εγκεκριμένο» reads like an official licence: say that an agronomist SIGNED («υπογραφή γεωπόνου»)
^παραλια$ | * | the coast class is «Παραλιακό» (an adjective, like Πεδινό), not «Παραλία» (a beach)
φυτει | * | «φυτεία/φυτείες» and «φύτευση» were both in use: the glossary term is «φύτευση» (dt-2a)
```

## Hindi column (hi) — worker screens, 2026-11-19, ALL «προς έλεγχο» (to be checked by a native speaker)
Hindi replaces Albanian (Bora, 2026-11-19). Safety texts (re-entry lock, waiting periods) are shown TOGETHER with the Greek text until a native speaker approves them.
| Greek | Hindi | Note |
|---|---|---|
| Έγινε | हो गया | button, with ✓ |
| Δεν έγινε | नहीं हुआ | button, with ✗ |
| Πίσω | पीछे | |
| Αναίρεση | वापस लें | 72 px button |
| Δουλειές / Σημερινές δουλειές | काम / आज के काम | |
| Συγκομιδή | कटाई | harvest |
| κλούβα | क्रेट | the crate keeps its everyday name |
| Παρατήρηση | निरीक्षण | |
| επανείσοδος (REI) | खेत में वापस जाना | «do not enter the field until …» |
| αναμονή (PHI) | प्रतीक्षा अवधि | before harvest |
| ψεκασμός | छिड़काव | |
| στρέμμα | στρ. | stays the Greek unit on screen |

| *hata-25, 2026-12-01, all «προς έλεγχο»:* | | |
| Η εργασία ολοκληρώθηκε | काम पूरा हुआ | bell: job finished |
| Ανέλαβε ο/η {worker} | {worker} ने काम ले लिया | bell; gender-neutral on purpose |
| στάλθηκε | भेजा गया | state mark |
| δεν έγινε δεκτό | स्वीकार नहीं हुआ | state mark |
| μόνο στο τηλέφωνο | सिर्फ़ फ़ोन में | state mark |
| Επαναλαμβανόμενες | दोहराए जाने वाले काम | heading |
| Επαναλαμβανόμενες σήμερα | आज के दोहराए जाने वाले काम | worker screen heading |

*Σήμερα preview B (PR #934, 2026-12-02), «προς έλεγχο» by Bora: «είδη με παραγγελία για {day}» (crops ordered for the day; tr «{day} için siparişli ürün», en «crops ordered for {day}»).*

*Pending Bora's approval, 2026-12-02 night, «προς έλεγχο» (Greek built from existing glossary words; Hindi to be checked by a native speaker):*
*hata-93 no-access screen (#988): «Δεν έχετε πλέον πρόσβαση» · «Ο λογαριασμός σας δεν είναι πια ενεργός σε αυτό το κτήμα. Ό,τι δεν είχε σταλεί μένει στο τηλέφωνο και δεν σβήνεται.» · «Επικοινωνήστε με τον ιδιοκτήτη του κτήματος.»*
*hata-98 sync chip (#990): «Ο διακομιστής είναι απασχολημένος. Θα ξαναδοκιμάσουμε.» (new word: «απασχολημένος»).*

*tp-18 (2026-12-11), red line on the harvest screen when the phone's clock is doubtful: «η ώρα του κινητού είναι λάθος» — Bora's exact words, approved by him on 30 Nov 2026 (BORA.md item 22), so a glossary term for rule 5. tr «telefonun saati yanlış», en «the phone's clock is wrong»; Hindi «फ़ोन की घड़ी गलत है» is «προς έλεγχο» (not yet checked by a native speaker).*
