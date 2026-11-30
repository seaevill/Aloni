# 2 · Worker advocate: one working day on the Aloni worker screen

Seat: seasonal workers (Hindi-speaking, some low-literacy, own or shared phone, outdoors, gloves, sun, dirt).
Build: `origin/main` 7db392a (2026-11-30), `vite preview` on :4402, Playwright Chromium (`/opt/pw-browsers/chromium`), 375×812 and 320×640, el-GR, Europe/Athens, DPR 2, touch. Demo «πλήρης σεζόν» (Άλλα → Ρυθμίσεις), then Άλλα → «Προβολή εργάτη», worker Νίκος.
Scripts and raw output: `scratchpad/wk/day.cjs` (`run375.jsonl`, `run320.jsonl`), `probe3.cjs` (splash), `probe4.cjs` (clock). Screenshots: `scratchpad/wk/shots/` (01–16). Everything below was measured unless marked *code reading*.
Limits: the Demo practice view only. The real-farm path (signed-in worker, server RPCs) was checked by reading `WorkerApp.tsx` and `App.tsx`, not run. Chromium, not WebKit/iOS: date pickers look different on an iPhone.

## What already works (keep it)
- All controls measured on jobs, harvest and observation are ≥ 72 px (0 below 72 px, all 3 views, both widths). No horizontal scroll at 320 px.
- Every small/muted text, heading and button on the worker screen measured ≥ 7:1 contrast (D6 target).
- «Έγινε» closes in **3 taps** (Έγινε → «πριν από 1 ώρα» → Επιβεβαίωση), the ev-27 target. A 10 s «Αναίρεση» follows.
- A locked job says why («Μην μπείτε… μέχρι»), and in Hindi the Greek original is shown too (`ts()`).
- Harvest uses a big counter (− / + / +5 / +10, numbers only) and crop drawings on the chips. That is exactly the Medhi recommendation (no free text except numbers).
- The data notice says «Δεν παρακολουθούμε τη θέση σας». Photos are re-encoded, so EXIF/GPS is dropped (`storePhoto`). That fits D7: no worker tracking.

## Tap counts and targets (375×812, Demo)

| Task | Taps measured | Target | Verdict |
|---|---|---|---|
| See my first own job | 0 taps, but it starts at **y = 1,238 px** (1,283 px at 320×640, i.e. 2.3 screens of 552 usable px). After «Κατάλαβα»: 753 px | ≤ 450 px (dv-22) | fails |
| Whole worker page | 3,282 px (3,428 at 320) | ≤ 2,000 px (dv-22) | fails |
| Job done | 3 (4 if the start is forgotten: the error appears only after Επιβεβαίωση) | 3 (ev-27) | ok |
| Job not done | 2 (Δεν έγινε → Άνεμος), **Demo only** | – | missing on real farm |
| Harvest 6 crates | 6 minimum (tab, crop, +5, +1, destination, Καταγραφή); 7 when the destination is forgotten | 4 from a cut card (ar-1c) | fails |
| Observation + photo | 5 plus camera (tab, field, kind, Φωτογραφία, Αποθήκευση) | – | ok, but silent failure (C7) |
| Switch to Hindi | 2 (button «EL» → «हिन्दी») | – | ok in taps, but the button can't be found (C5) |
| Words on the jobs view | 257 words (el), 307 words (hi) | Medhi: minimal text | text-heavy |

## Medhi et al. 2011 checklist (worker view)

| Recommendation | State today | Evidence |
|---|---|---|
| Graphical cues | partial | Icons on the 3 tabs and the crop chips. Job cards, observation kinds (dew/frost/pest), field buttons and the language button are text only |
| Voice annotation | none | no audio anywhere |
| Local language (text + audio) | partial | Hindi text exists. 25 % of the letters on the Hindi jobs view are Greek (256 Greek vs 771 Devanagari): field names, product names, notes, «Επαναλαμβανόμενες σήμερα» (missing `ui.rec.today`/`ui.rec.title` in hi) |
| Flat navigation | ok | 3 tabs, no menus. But the page is long: the depth moved into scrolling |
| No free-text input except numbers | mostly | the harvest counter is right. The «Έγινε» start/end use date-time pickers (chips help); the notes and the >7-day late reason are free text |
| No scrolling menus | fails | 12 crop chips in harvest, 7 field buttons in observation, 3,282 px page |
| Human mediator for onboarding | none | the first screen is a 6-paragraph data notice (~70 words); no practice round on the worker's own phone |

Caveat from the research file: one 2011 study, feature phones, mobile banking, n≈20 per arm, and the 100 % graphical completion was *with* help. Use it as direction, not as proof.

## The 12 harshest complaints to expect (worker voice → fact)

1. **"I finished at eleven and the phone wrote seven."** → The end time of «Έγινε» is set once, when the worker screen opens (`WorkerApp.tsx:80`, `useState(athensLocalNow(new Date()))`), and is never refreshed. I opened at 07:00 Athens, advanced the clock 4 h and pressed Έγινε. The end was prefilled **2026-11-30T07:00**, and «πριν από 30 λεπτά» gave start 06:30 (`probe4.cjs`). PHI/REI count from the END (DECISIONS 2026-11-18), so the field re-opens up to hours too early, and the spray register is wrong. **Safety bug, not queued.**
2. **"The phone says 'will be sent when there is signal' even for jobs Bora already has."** → On «Έχουν γίνει», every done card shows `queuedKey(SYNC_CONNECTED)` unconditionally (`WorkerApp.tsx:206`). On a real farm that is «Αποθηκεύτηκε · θα σταλεί όταν έχει σήμα» even after the server has accepted the record. The waiting card (`:200`) shows the same words, so "sent" and "waiting" look identical. The harvest saved line does the same (`:168`). With the network off (`setOffline`) the worker screen showed no offline line at all. *Code reading for the real farm; Demo measured.*
3. **"I scroll and scroll before I see my job."** → The first own job is at 1,238 px. Above it: the static splash logo, never removed (96 px + margin at y=48, `probe3.cjs`; known UI-03 → dt-1/ev-20); the language button (82 px); the title; and the open data notice (581 px). In Hindi, a two-language «under review» badge comes first.
4. **"I can't read where to go."** → In Hindi, field names stay Greek on every card, crop chip header and observation button («Λάκκα», «Ράχη», «Μεγάλος Κάμπος»). Notes from Bora stay Greek. «Επαναλαμβανόμενες σήμερα / Έλεγχος χωραφιών» is untranslated (missing hi keys).
5. **"The big button says EL. What is EL?"** → The language control is a 72 px button labelled with the current code (EL/TR/EN). It has no globe icon. «हिन्दी» appears only after opening it. A Hindi reader on a phone set to Greek cannot find their language.
6. **"It rained, I didn't spray, and there's no button for that."** → On a real farm «Δεν έγινε» is hidden (`{!real && …}`, `WorkerApp.tsx:180`). The server has no function for it (DECISIONS 2026-11-19: "a decision for the next round"). The job stays open, then turns «Καθυστερημένες» in red, as if the worker had failed.
7. **"I pressed save on the dew photo and nothing happened."** → Αποθήκευση παρατήρησης with a kind but no field does nothing: no message, no focus, no toast (`buildObservation` returns undefined, `saveObservation` returns silently). Measured: `obsNoParcel = []`.
8. **"Why do I have to say where the crates went? Bora loads them."** → On the worker form the destination (Αποθήκη / Απευθείας φόρτωση) is required (`big && dest === undefined`). The error appears only after Καταγραφή. A worker who doesn't know will guess, which puts wrong data in the stock.
9. **"The big words on my job are a chemical I can't say."** → On an own-job card the title is the product («Bacillus thuringiensis υποεί-δος kurstaki WG», hyphenated over 2 lines). Field and crop sit in a small 14 px line under it. ev-26 put "what/where first" only on FREE-job cards.
10. **"Most of my day is cutting and weeding, but the phone only knows spraying."** → The jobs list is `kind === 'spray'` only (`:85`). Recurring jobs («Έλεγχος χωραφιών») are read-only cards with no «Έγινε». Cutting appears only as the harvest counter.
11. **"How much do I put in my 16-litre tank? It says 0,1 kg per στρ."** → The card shows the dose per στρέμμα («Δόση: 0,1 kg/στρ.»). The worker mixes per tank. The owner has a tank calculator (`SprayCalcSheet`), but the worker never sees its result.
12. **"I'm a woman and the screen talks like I'm a man; and it calls me मज़दूर."** → The Hindi uses masculine first-person forms: «मैं लेता हूँ» (take job), «समझ गया» (understood). The note author line reads «मज़दूर से» ("from a labourer", can feel demeaning), while the roster label is «कर्मचारी». One of the three Demo workers is Ελένη.

Also seen (smaller): «Έξοδος από την προβολή εργάτη» is shown to a real worker account, and pressing it does nothing (App.tsx:57 keeps the worker screen for `isWorkerAccount`). The toast «Θα καταγραφεί σε 10″» uses the ″ sign for seconds, and in Hindi says «काम… दर्ज होगा» ("job will be recorded") even for an observation or harvest. «Έχουν γίνει» is unsorted (15, 10, 30, 27 Νοε; queued in dt-8). A worker cannot see her own crates for today (only the last save), although per-worker crate counts (`cut_by`) are kept about her.

## What will confuse a first-day worker
- The first thing on screen is a large Greek or Hindi paragraph about data, with a ▼ «Τα δεδομένα σας», not "your work today". It looks like a contract to sign.
- The splash ring at the top looks like a loading spinner that never finishes.
- The «Εργάτης: Νίκος / Θεόδωρος / Ελένη» picker (Demo) looks like "who are you?" every time.
- There are two "notes": the tab «Σημείωση» (an observation for Bora, with photo) and «＋ Σημείωση για αύριο» (a reminder). Which one reports frost?
- «Το αναλαμβάνω» on a free spray job: may I spray without Bora? Do I need a licence? (unconsidered, below)
- After «Έγινε», the job disappears and the line "will be sent when an account is connected" (Demo) or "when there is signal" (real) appears. Did it work or not?
- «Καθυστερημένες 1» in red-brown on the first day, for a job assigned Saturday.
- The start-time picker shows an empty «mm/dd/yyyy, --:--» (Chromium). On iOS it is a native wheel, which is hard with gloves; the chips help, if she notices them below the box.

## Proposals

| # | Problem | Evidence | Smallest change | Queued id | Class |
|---|---|---|---|---|---|
| P1 | End time of «Έγινε» frozen at screen open → wrong register, REI/PHI start too early | C1, `probe4.cjs`, `WorkerApp.tsx:80` | Set `when` to now each time «Έγινε» opens (`setWhen(athensLocalNow(new Date()))` in the Έγινε handler). Red e2e with `page.clock`: open at 07:00, press at 11:00 → end 11:00. Check the owner spray form and HarvestForm for the same pattern | none (new) | **hata** (P0, safety) |
| P2 | "Sent" and "waiting" look the same; no offline line on the worker screen | C2, `:168,:200,:206` | Done cards: show «Στάλθηκε» (or nothing) once the outbox has no pending op for that job. Keep the queued line only for `waiting`. Add the existing neutral offline line to the worker header. Terms must come from the glossary; if missing → bekleyen_kararlar | dv-23 (offline line, owner) only partly | **hata** |
| P3 | Observation save silently does nothing | C7 | Same pattern as HarvestForm: on a missing field or kind, show an error and focus it (keys exist? if not → glossary). Red e2e | none | **hata** |
| P4 | Missing Hindi keys on the worker screen | C4 | Add `ui.rec.today`, `ui.rec.title` to `ui.hi.json`. Extend `hindi-worker.spec.ts` to fail on any Greek string coming from an i18n key (names excluded) | none (gap of ev-12/hindi test) | **hata** |
| P5 | «Έξοδος» on a real worker account is a dead button | `App.tsx:57`, `WorkerApp.tsx:247` | Render it only when `!real` | none | **hata** (small) |
| P6 | First own job at 1,238 px; data notice and splash in the way | C3 | Already planned: dv-22 (order, notice only until «Κατάλαβα», then a row at the bottom), ev-20/dt-1 (splash). Add to dv-22's done-test: measure **with the Hindi badge** and at 320×640 too | dv-22, dt-1 (ev-20) | tasarım |
| P7 | Own-job card leads with the chemical name | C9 | Own-job card in the same order as the free card: crop drawing + «Ψεκασμός · Μαϊντανός · Λάκκα» large, product second (the product is still needed to match the bottle) | dv-22 / dt-10 (extend scope; dt-10 already makes the dose line big) | tasarım |
| P8 | The language button can't be found | C5 | Globe icon + the language's own name on the button («हिन्दी», «Ελληνικά»), not a code. Show this button once, first, on a fresh worker phone | dv-22 («EL ▾» planned: change to icon + native name) | tasarım |
| P9 | Text-only observation kinds and field buttons | Medhi graphical cues | Icon per kind (drop = dew, snowflake = frost, bug = pest, leaf spot = disease); the parcel sketch thumbnail on each field button. Rule: never remove ✓ ✗ 🔒 from worker buttons without an icon in their place (dv-5 removes text glyphs from strings) | dt-6 / dv-5 (guard), none for kind icons | tasarım |
| P10 | Field names unreadable in Hindi | C4 | Options for Bora: (a) Devanagari transliteration stored per field (Bora or a speaker writes it, never machine-guessed); (b) a number + colour per field, painted on the field post and shown on the screen. (b) also helps low-literate Greek and Albanian workers | none | **Bora kararı** |
| P11 | No «Δεν έγινε» on the real farm | C6, DECISIONS 2026-11-19 | Server function `skip_spray_job(job, reason)`: new SQL file, red test with real worker role, Bora applies. Until then show «Δεν έγινε → πείτε στον υπεύθυνο» so the button is not simply missing | none | **Bora kararı** (SQL) |
| P12 | Destination required from a worker who doesn't know | C8 | On the worker form: destination optional, or a third choice «Δεν ξέρω» stored as unknown (rule: missing = unknown, never a default). Saves 1 tap and a wrong guess | ar-1c touches the harvest form; not covered | **Bora kararı** |
| P13 | Harvest 6–7 taps vs target 4 | tap table | Already planned: cut card opens the counter with the crop chosen (ar-1c, dv-24). Add P12 so the 4-tap target is reachable | ar-1c, dv-24 | özellik |
| P14 | Only spray jobs can be marked done | C10 | «Έγινε» (1 tap, no time picker) on recurring/today cards, stored as a plain job record | none | özellik (Bora picks job kinds) |
| P15 | Dose per στρ., the worker mixes per tank | C11 | Show the owner's own tank calculation on the card when Bora saved one for that job («Ψεκαστήρας 16 L: … g»); otherwise nothing. The app never computes a dose on its own (safety rule 1) | none | **Bora kararı** |
| P16 | Gendered and pejorative Hindi forms | C12 | Native-speaker pass (already flagged by `lang.review`): neutral forms («ले लें», «ठीक है»), one word for worker («कर्मचारी»). Same pass: the ″ sign in the toast → «सेकंड»/«δευτερόλεπτα», and a toast text per record type | `lang.review` badge exists; no queue item | **Bora kararı** (new Hindi terms) |
| P17 | No voice | Medhi: voice 13/18 vs text 0/20 | A ▶ button on the 6 fixed messages (lock, done, not done, saved, harvest saved, data notice), using recordings Bora gets a Hindi speaker to make (no TTS invented). Offline: precache ~6 short files | none | **Bora kararı** (who records; Albanian too?) |
| P18 | No human onboarding | Medhi: human mediator | A 10-minute "first day with Bora" checklist in RUNBOOK (Greek/Turkish): Bora sits with the worker, opens the Demo practice view on the worker's phone, does Έγινε / harvest / photo once together, then switches to the real farm. Also allow the Demo practice view on a worker account | none | özellik + Bora kararı |
| P19 | A worker can't see what is recorded about her | right of access (data notice line «Μπορείτε να ζητήσετε…»), `cut_by` | «Σήμερα έκοψα: 6 κλούβες» line and «Οι παρατηρήσεις μου (3)» on her own screen: only her own rows, no ranking, no comparison with others | none | özellik (Bora kararı: whether crate counts per worker are shown at all) |

## Criteria nobody has written down yet (worker side)
- **Spray licence:** a free spray job can be taken by any worker («Το αναλαμβάνω»). EU/Greek law expects professional users of plant-protection products to hold a training certificate. *Unverified here; research before deciding.* Should the roster mark who may spray, and the board offer spray jobs only to them? → Bora kararı.
- **PPE on the job card:** gloves, mask, overalls come from the label. Show them only from signed label data, never invented (rule 1). Unknown = «άγνωστο». → needs label fields (agronomist).
- **Shared farm phone:** still an open decision (CLAUDE.md). On a shared phone, every record carries whoever is signed in. Before a pilot, decide on a "who is holding the phone?" step (1 tap, names + photos), or one phone per worker.
- **Working-time evidence:** start/end of spraying and crate counts per person are working-time data about the worker. Keep them for the register only, not for piece-rate ranking, unless Bora decides and the data notice says so (D7: proportionality).
- **Heat and light:** a full-sun test on a real iPhone (D6: 7:1 may not suffice). 14 px text still appears 18 times on the Greek jobs view and 16 times in Hindi. Devanagari at 14 px is hard to read outdoors. Proposal: worker minimum 16 px (Hindi 18 px), checked in dt-10.
- **Albanian:** still an open decision; the number+colour field scheme (P10) and voice (P17) lower the cost of any extra language.
