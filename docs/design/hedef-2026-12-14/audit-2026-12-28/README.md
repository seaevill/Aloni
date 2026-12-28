# Screen audit, 2026-12-28

Every screen of the app on `main` at `2ed69a82d`, for the visual target programme ([`../SPEC-2026-12-28.md`](../SPEC-2026-12-28.md)).

**How they were taken:** production build (`npm run build`), `vite preview`, Chromium (`/opt/pw-browsers/chromium`; WebKit is not installed on this machine), 375 px wide, device scale 2, `el-GR`, normal text size, clock fixed at `TEST_NOW` (2026-11-20 10:30 UTC, the e2e clock), season Demo loaded through Άλλα → Ρυθμίσεις και σύνδεση → `demo-season-load`. Full-page captures; fixed and sticky bars are put in normal flow for the shot (same trick as `npm run ui-scan`), so the tab bar sits at the bottom of each image. The capture steps are the ones of `app/tests/e2e/demo-season-walk.spec.ts` plus the form, sheet, empty-farm and onboarding steps named in the table below; vt-1 turns them into `npm run compare`. Measured computed styles quoted in the spec (§2, §7) come from the same run.

To keep the folder under 8 MB the PNGs are palette-reduced (128 colours) and pages taller than 2,400 CSS px are cut at 2,400 px (`12-history`, `41-parcel-detail`, `50-orders`, `52-…`, `54-…`, `61-…`, `62-stock`, `63-cash`, `66-photos`, `67-info`, `68-settings`, `70-worker`, `20-spray-form`).

## `screens/` (app only, 750 px wide = 375 px at 2x)

| File | Screen |
|---|---|
| `00-onboarding-1/2` | first-run onboarding (two steps) |
| `01-empty-*` | empty farm: Σήμερα, Χωράφια, Φυτά, Παραγγελίες |
| `02-parcel-form-new` | new field form (empty farm) |
| `10-today` | Σήμερα, owner, season Demo |
| `11-today-cut-sheet` | Σήμερα → cut list sheet (`num-cut`) |
| `12-history` | Σήμερα → Όλο το ιστορικό |
| `20-spray-form` | Νέος ψεκασμός |
| `21-harvest-form` | Καταγραφή συγκομιδής |
| `30-crops`, `31-crop-detail`, `32-season-calendar` | Φυτά, Σπανάκι, Ημερολόγιο σεζόν |
| `40-parcels`, `41-parcel-detail` | Χωράφια, Λάκκα |
| `43-map-draw` | field map (MapLibre); the tile host is blocked on this machine, so no tiles are drawn |
| `50-orders` | Παραγγελίες (one long page; the tab has no section chips on main) |
| `51-orders-fourweeks` | «Παραγγελίες ανά εβδομάδα» block (clip; the fixed tab bar shows over it) |
| `52-orders-tomorrow-sheet` | Αύριο φεύγουν → crop sheet |
| `53-customers`, `54-customer-page` | Πελάτες, Πελάτης Α |
| `60-more` | Άλλα menu |
| `61-spray-log-register` | Αρχείο ψεκασμών |
| `62-stock`, `62b-stock-lots` | Αποθήκη, one product's lots |
| `63-cash` | Ταμείο |
| `64-workers` | Εργάτες |
| `65-weekly-report` | Εβδομαδιαία αναφορά |
| `66-photos` | Φωτογραφίες |
| `67-info` | Πληροφορίες |
| `68-settings` | Ρυθμίσεις και σύνδεση (screen mode, farm, Demo, sign-in, backup) |
| `70-worker` | worker screen (Demo «Προβολή εργάτη», Νίκος) |

Not reached in this run: the sign-in flow against a backend (the app build has the live features off; the `live` e2e project covers it), the Hindi worker screen (see `docs/design/demo-season-2026-11-26/` and ui-scan), error bands that need a failing database.

## `side-by-side/` (774 px wide, 1x)

App on the left (top of the page when the page is longer than the drawing), drawing on the right. Green label = the screen's own drawing; orange label = no drawing exists, the right side is the drawing whose pattern that screen follows (SPEC §5).
