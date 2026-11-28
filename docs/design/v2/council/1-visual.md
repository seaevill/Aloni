# Aloni – visual design review and «Design system v2» (2026-11-28)

Author: senior visual/product designer, design council. Build: `main` ac384f8, `vite preview` :4191, Chromium 1243, 375×812, DPR 2, el-GR, Europe/Athens, Demo «Επίδειξη: πλήρης σεζόν» (fictional data). Mockup: `scratchpad/design/mockup-v2.html`. Nothing in the repo was edited.

Brief from Bora (2026-11-28): the app still does not look professional. He wants a modern, more realistic design inspired by good apps, done gradually, with care for every small detail.

Paths below are short forms. `current/` = `/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/design/current/`. The repo is at `scratchpad/eval/Aloni/`.

---

## 1. Diagnosis of the current look

**Screenshots taken today** (each has a `-fold.png` for the first 812 px and a `-full.png` for the whole page):

| Screen | File | Page height at 375 |
|---|---|---|
| Σήμερα | `current/01-today-*.png` | 4,112 px (≈5 screens) |
| Φυτά | `current/02-crops-*.png` | 1,305 |
| Crop detail (Άνηθος) | `current/03-crop-detail-*.png` | 3,412 |
| Χωράφια | `current/04-parcels-*.png` | 1,970 |
| Parcel detail (Λάκκα) | `current/05-parcel-detail-*.png` | 4,852 |
| Άλλα | `current/06-more-*.png` | 1,417 |
| Αποθήκη | `current/07-stock-*.png` | 7,491 |
| Μητρώο | `current/08-register-*.png` | 4,170 |
| Worker | `current/09-worker-*.png` | 3,204 |

The text dumps `current/01-today.txt`, `03-crop-detail.txt`, `05-parcel-detail.txt` and `09-worker.txt` are the source of every Greek string in the mockup. The script is `scratchpad/design/tools/shots.js`. The weather-sheet and quick-add states were not captured, because the worker view persisted after step 9.

**What already works (keep it):** the tokens file exists, nothing overflows sideways, tap targets are large, the crop drawings have a real hand-drawn character (`02-crops-fold`), the «Φως ημέρας» sun mode exists, status chips pair an icon with a word, and reduced-motion is handled.

**Why it does not read as "professional".** The problem is hierarchy, weight and rhythm, not colour.

1. **Everything shouts at the same volume.** Today's fold (`01-today-fold.png`) holds a forest header, a forest hero card, a lime full-width button, two forest blocks («Νέος ψεκασμός», «Καταγραφή συγκομιδής»), a forest FAB and a lime tab pill. That is six heavy dark-or-lime masses in 812 px, so nothing stands out. Good utility apps keep about 95 % of the surface neutral and spend accent colour only where it carries meaning ([Things design study](https://blakecrosley.com/guides/design/things)). Linear's principle is that elements "should not compete for attention they haven't earned" ([Linear, design refresh](https://linear.app/now/behind-the-latest-design-refresh)).
2. **The type is too heavy, and big at the wrong levels.** Commissioner 800 is used on the page title, section headings, row titles and button labels at once («Κοπή σήμερα», «Εργασίες», «Καιρός» are all 22–30/800). Bold headings at every level flatten the hierarchy. Row text at 18/700 next to 16/400 metadata reads as a form. A wide geometric face at 800 also looks "app-builder" rather than native.
3. **There is no grouping rhythm.** Sections are separated by headings floating on beige. The cards in between have mixed padding (16 px here, 28 px there) and 0 px gaps where `--sp-3` is undefined (UI-02 in `2-interface.md`). The eye cannot tell where one block ends. Inset grouped lists (iOS Settings, Health) solve this with one container radius, one inset and hairline row dividers.
4. **Numbers are not designed.** «77» sits next to a broken-looking sparkline (`01-today-fold`, UI-18). «6 φυτεύσεις» sets the unit in heavy bold, so there are two competing baselines. «77» is not labelled as a 7-day total (U11). The weather numbers sit 2,200 px down the page. Apple Weather's modular tiles show one value per tile, large, with a small label, and put the forecast first ([MacRumors, iOS 15 Weather](https://www.macrumors.com/guide/ios-15-weather-app/)).
5. **Detail screens start with what matters least.**
   - The crop page opens with a 256 px illustration, then a «Φυτείες 1» card that repeats the heading below it (`03-crop-detail-fold`).
   - The parcel page opens with the area and «Κοπή: δεν υπάρχει…» at 13.3 px (UI-05). Then comes a large sketch card with empty white margins, then three rows of «—» (`05-parcel-detail-fold`). Showing an unknown as «—» breaks the house rule to write «άγνωστο».
6. **Two kinds of chrome.** The forest band shows on Σήμερα and the parcel detail but not on the crop detail. «Επιστροφή» is a text link on sage on one screen and white text on forest on another. The tab bar has a lime pill plus a separate 3 px bar on top: two selection signals for one state.
7. **The worker screen opens with the wrong things** (`09-worker-fold`). First come a 160 px logo, a four-button language grid, a data-privacy accordion and a 72 px bell. The bottom-bar label hyphenates («Συγκο-μιδή»). The first job is about 1,600 px down. The splash ring also appears on every screen (UI-03).
8. **Lime is overused.** It is the hero button, the tab pill, the badge, the planting fill and the chip fill. As a fill behind dark text it is legible (13.5:1), but when it is everywhere it stops meaning "go".
9. **Elevation is muddled.** Cards have both a border and a soft shadow, sheets have a large shadow, and buttons have a border. In strong sun soft shadows vanish and only borders and fills read ([sun/glove practitioner guide](https://thisisglance.com/learning-centre/how-should-i-design-apps-for-construction-workers)).

---

## 2. Design system v2

**Principles.** Each says what we take from a reference app and why. We copy no assets, names or layouts one-to-one.

- **Calm surface, loud facts.** The surface stays neutral and colour appears only for status, plus one brand colour for the primary action (Things, Linear).
- **Inset grouped lists for records, tiles for numbers.** Lists follow iOS Settings and Health; weather and crates are modular tiles as in Apple Weather. A card holds rows or one number. Cards never nest.
- **Map-and-list for places.** Field apps lead with the field map and hang jobs on it ([fieldmargin](https://apps.apple.com/gb/app/fieldmargin/id1096607801), [Farmable](https://apps.apple.com/us/app/farmable-farm-manager-app/id1456760199)). Aloni keeps its sketch, but makes it the header of the parcel page rather than a floating card.
- **Sun and gloves first.** Text contrast is at least 7:1 (the house bar, above WCAG AA 4.5:1). Targets are at least 56 px for the owner and 72 px for workers, against a platform minimum of 44 pt ([Apple HIG, accessibility](https://developer-rno.apple.com/design/human-interface-guidelines/foundations/accessibility)). Gloved use argues for 50–60 px plus gaps ([practitioner guide](https://thisisglance.com/learning-centre/how-should-i-design-apps-for-construction-workers)). Solid fills are preferred over shadows.

### 2.1 Colour roles (light)

Every text pair below was checked with `scratchpad/design/tools/contrast.js` (WCAG relative luminance).

| Token | Value | Role | Checked pair |
|---|---|---|---|
| `--c-bg` | `#F4F3EE` | page (warm paper; less yellow than `#f5f2e9`) | – |
| `--c-surface` | `#FFFFFF` | cards, sheets, tab bar | – |
| `--c-surface-2` | `#ECEBE4` | inset wells, segmented track, pressed row | – |
| `--c-ink` | `#14201A` | primary text, icons | 15.1 on bg, 16.8 on surface |
| `--c-ink-2` | `#3A463F` | secondary text, captions, units | 8.9 on bg, 9.9 on surface, 8.3 on surface-2 |
| `--c-line` | `#DEDCD2` | hairlines, card edges (decorative only) | – |
| `--c-line-strong` | `#7D8379` | input and outline-button borders (non-text) | 3.9 on surface, 3.5 on bg (≥3:1) |
| `--c-brand` | `#1E5236` | primary button fill, links, selected tab | white on it 9.1; as text 8.2 on bg |
| `--c-brand-tint` | `#E3EFDE` | selected tab pill, icon and crop tiles | ink 14.1, brand 7.6 |
| `--c-accent` | `#D5F36B` | lime: **only** the single most important CTA on Σήμερα and the selected part of a sketch; always with ink text | ink 13.5 |
| `--c-focus` | `#14201A` 2 px ring + 2 px white offset | keyboard focus | – |

Rules:
- No grey text token lighter than `--c-ink-2`, so placeholders use `--c-ink-2` too.
- Lime is never text. Green and red never carry meaning alone (brand.md).
- At most about 10 % of a screen's pixels are coloured; the rest is bg, surface and ink.

**Status pairs.** Each has one fill, one ink and one icon, all ≥7:1. One meaning each, never decoration.

| Status | Fill | Ink (ratio) | Icon | Example (on-screen Greek) |
|---|---|---|---|---|
| `free`: no recorded wait | `#E4F2CC` | `#173F22` (10.1) | sickle | «Χωρίς αναμονή» (proposed rename of «Έτοιμο για κοπή», U13) |
| `hold`: PHI or REI running | `#FBE4DC` | `#6E1708` (9.6) | hourglass | «Αναμονή έως 13 Δεκ, 09:00» |
| `blocked` | `#7A1A0C` | `#FFFFFF` (10.6) | lock | «Μην μπείτε έως Δευ 30 Νοε, 09:00» |
| `warn` / `unsigned` | `#FFEDC2` | `#432C00` (11.4) | clock / pen-off | «Λείπουν 20», «Χωρίς υπογραφή γεωπόνου» |
| `frost` | `#E1ECFA` | `#0A2C52` (11.8) | snowflake | only from a signed rule |
| `unknown` | `#FFFFFF`, 2 px dashed `--c-line-strong` | `#2D3A32` (11.9) | question | «Άγνωστη αναμονή», «άγνωστο» |
| `neutral` | `#EEEDE6` | `#2D3A32` (10.2) | info | «Χωρίς φύτευση», «Σε ανάπτυξη» |

**Dark mode (optional, phase 2).** It follows `prefers-color-scheme` and is never forced.

| Role | Value | Ratio |
|---|---|---|
| bg / surface | `#0F1612` / `#18211B` | – |
| ink | `#EEF1EA` | 14.5 on surface |
| ink-2 | `#BFC8BE` | 9.6 on surface |
| line | `#2C362F` | – |
| primary | lime `#CDEB6A` with ink `#0F1612` | 13.7 |
| hold | `#3A140C` / `#FFD9CC` | 12.5 |
| warn | `#33260A` / `#FFE7A8` | 12.1 |
| free | `#17301C` / `#D4F0B0` | 11.4 |

«Φως ημέρας» (black on white, +12.5 %) stays the outdoor answer. Dark mode is for evenings in the office, not the field.

### 2.2 Type

**Font stack.** `-apple-system, BlinkMacSystemFont, "SF Pro Text", "Segoe UI", Roboto, "Noto Sans", system-ui, sans-serif`. Hindi puts `"Noto Sans Devanagari", "Kohinoor Devanagari"` first.

Why the system font:
- SF Pro (iOS) and Roboto/Noto (Android) have complete monotonic Greek with correct tonos placement.
- The app reads as native.
- It removes 83 kB of woff2 from the first visit (UI-19).

Commissioner stays only in the outlined wordmark SVG. If the team wants to keep the brand face, use it only for `--t-display` numerals, never for body text (a team decision, delegated by Bora on 2026-11-28).

**Scale.** Sizes are in rem so that sun mode and text zoom scale them; px is shown at 100 %.

| Token | Size / line | Weight | Use |
|---|---|---|---|
| `--t-display` | 34/40 | 700 | one hero number per block (crates, temperature) |
| `--t-title` | 28/34 | 700 | page large title (collapses into the bar on scroll) |
| `--t-h2` | 20/26 | 600 | section header above a group |
| `--t-row` | 17/22 | 600 | row title, card title, button label |
| `--t-body` | 16/22 | 400 | body text, values |
| `--t-meta` | 14/20 | 500 | metadata, captions, chip text, tab labels |

- No size below 14 px and no weight above 700 (800 is retired). Four weights in all: 400, 500, 600, 700.
- Letter-spacing is −0.01em on title and display, 0 elsewhere. Never letter-space Greek caps.

**Numerals.**
- `font-variant-numeric: tabular-nums` on every number in a list, tile, counter or table.
- A number and its unit are joined with U+00A0 («12 στρ.», «6 km/h»). The unit is one step smaller and set in `--c-ink-2`.
- Ranges use an en dash without spaces («3–17°»). Decimals use a comma and thousands a dot (U15).

**Greek typography quirks.**
1. Capitals drop the tonos: «ΣΗΜΕΡΑ», not «ΣΉΜΕΡΑ». Avoid all-caps altogether (sentence case everywhere), so no engine needs to get this right.
2. Never case-convert data in JS. `toUpperCase` loses «ς» on round trips.
3. Greek words are long. Use `hyphens:auto` only in body paragraphs with `lang="el"`, never in buttons, tabs or chips. Those get shorter labels instead (U25).
4. Use «» for quotes and «;» for the question mark (type the normal semicolon).
5. Dates come from `Intl` in Europe/Athens: «Κυρ 29 Νοε», «Δευ 30 Νοε, 09:00».

### 2.3 Spacing, radii, elevation

**Spacing** uses a 4 px base: `--s-1:4px --s-2:8px --s-3:12px --s-4:16px --s-5:20px --s-6:24px --s-8:32px --s-10:40px`. No other values are allowed; this replaces the 10 `--sp-*` and 10 `--rs-*` tokens. Standard uses:
- page gutter 16
- card padding 16
- row padding 12 vertical, 16 horizontal (minimum height still 56)
- 24 between groups, 8 between a section header and its group

**Radii:** `--r-1:8px` for small inner tiles, `--r-2:12px` for buttons, inputs and tiles, `--r-3:16px` for cards and grouped lists, `--r-4:24px` for sheet top corners, and `--r-full` for chips and badges. That is five values instead of the seven in use now. Today's 22 px cards with pill-shaped buttons are what make the app look toy-like; 16/12 is calmer.

**Elevation.** Three levels:
- **0, flat:** rows, and tiles inside a card.
- **1, card:** surface with a 1 px `--c-line` border and no shadow, so it holds up in sun.
- **2, floating:** the tab bar and sticky bars get a `0 -1px 0 var(--c-line)` hairline. Sheets and toasts get `0 8px 24px rgba(20,32,26,.16)`.

Sun mode removes all shadows and turns borders black, as it does today.

### 2.4 Icons

- **One set:** the existing `icons/Icon.tsx`, normalised to a 24 px grid with a **1.75 px stroke** (2 px reads heavy beside 17 px system text). Round caps and joins, `currentColor`, no fills except dots.
- **Sizes:** 16 in chips, 20 in rows, 24 in tabs and the app bar.
- **Labels:** every icon has a text label beside it, except the app-bar bell and share, which get an `aria-label`.
- **Status glyphs** (hourglass, lock, question, sickle, clock) are reserved for status and are never buttons. «×» means "close" and nothing else.
- **No emoji or dingbats in UI strings:** «✓ Έγινε», «＋ Σημείωση» and «🔒» become icon components.

### 2.5 Illustration

The crop drawings (`illustrations/crops/*`) are the app's face; keep them and change their use.

| Where | Drawing | Container |
|---|---|---|
| List rows | 32 px | 48 px `--c-brand-tint` tile |
| Crop-page header, beside the name | 44 px | 64 px tile (replaces the 256 px circle above the name) |
| Empty states only | 120 px | none |

- Style: one `--c-ink` stroke plus one tint fill.
- They are decorative (`aria-hidden`), and the name is always printed next to them.
- They never encode health or readiness.
- No photos in the chrome. A photo is evidence attached to a record.

### 2.6 Motion

- **Durations:** `--d-1:120ms` (press, fade), `--d-2:200ms` (chip, toast), `--d-3:280ms` (sheet, check-draw). Easing `cubic-bezier(.2,.8,.2,1)`.
- **Allowed:** press scale .98, sheet slide, toast slide and fade, the «Έγινε» check-draw after the write commits, the crate-counter tick, and the large-title collapse.
- **Forbidden:** loops, pulsing alerts, shimmer skeletons, parallax, and anything that delays input.
- **Reduced motion:** under `prefers-reduced-motion: reduce`, transforms become `none` and fades take ≤120 ms. The existing `ds/motion.css` already does this; keep it.

### 2.7 Empty, loading, error, unknown

- **Empty:** a 120 px illustration, a `--t-row` headline, one `--t-body` sentence and one primary button. Never a bare «—».
- **Unknown value:** «άγνωστο» in `--c-ink-2`, optionally with the reason («άγνωστο – λείπει η παροχή»). Never 0, «—» or blank. In a stat tile, «άγνωστο» takes the value slot at `--t-row` size, not display size.
- **Loading:** local data is near-instant (Dexie). Show nothing for under 300 ms, then a static block in `--c-surface-2` labelled «Φόρτωση…». No shimmer.
- **Error:** an inline `warn` banner inside the affected group with one action («Δοκιμάστε ξανά»). It never blocks the page, and a failed save keeps what the user typed.

### 2.8 Status chip vs badge

- **Status chip:** 28 px high, 14/600, `--r-full`, a 16 px icon and 10 px side padding. Not interactive.
- **Count badge:** at least 20 px, 14/700, ink on accent. Used on the bell and the tab icons only.
- **Filter or choice chip:** a different, interactive component (§3).
- A status chip is never a button.

---

## 3. Component specs

**App bar.** One pattern everywhere, replacing the forest band.
- Sticky, 52 px plus safe area. Background is `--c-bg` at 92 % with `backdrop-filter: blur(20px)`, falling back to solid. A hairline bottom border appears after 8 px of scroll.
- Left: back «‹ Φυτά», labelled with the previous screen's name, 17/400 brand, 56 px hit area.
- Right: at most 2 icon buttons, 48×48 visual and 56 hit, with a 24 px icon.
- Below the bar: a large `--t-title` with an optional `--t-meta` subtitle («Κυρ 29 Νοε · Κτήμα επίδειξης»). It collapses into the bar on scroll.
- Forest is retired from chrome.

**Bottom tab bar.**
- 4 tabs (Σήμερα, Φυτά, Χωράφια, Άλλα). 64 px plus safe area, surface with a top hairline.
- A 24 px icon above a 14/600 label: one line, never hyphenated.
- Selected: brand icon and label on a 56×32 `--c-brand-tint` pill. The extra 3 px bar goes, leaving one signal.
- Unselected: `--c-ink-2`. The hit area is the whole column.

**Card.** Surface, `--r-3`, a 1 px `--c-line` border, 16 px padding and no shadow. An optional header row holds a `--t-row` title and a `--t-meta` trailing link («Όλα ›»). Never nested.

**Grouped list and row.**
- The list is a card with padding 0.
- Rows are at least 56 px high (72 for workers), with 16 px side and 12 px vertical padding.
- Leading slot: a 32–48 px icon or crop tile. Title in `--t-row`; subtitle in `--t-meta` ink-2, at most 2 lines.
- Trailing slot: a value (tabular, right-aligned), a status chip or a 20 px chevron.
- Dividers are a 1 px `--c-line` inset to the start of the text. Pressed state is `--c-surface-2`. The whole row is one target.

**Stat tile.**
- Tiles sit 2-up with a 12 px gap. Surface, `--r-3`, padding 14/16.
- The label goes above, in `--t-meta` ink-2. The value is `--t-display` (or `--t-h2` when compact), tabular, with the unit in `--t-body` ink-2.
- A one-line qualifier states the time window («σύνολο 7 ημερών»).
- Unknown values show «άγνωστο». The only chart allowed is 7 daily bars (replaces the line, UI-18).

**Chip (filter / choice).**
- Interactive. 44 px high for the owner, 72 for workers. `--r-full`, a 1 px `--c-line-strong` border, 16/500 text.
- Selected: `--c-brand` fill, white text and a check icon, so colour is never the only signal.
- A horizontally scrolling row is allowed for filters only.

**Primary button.**
- 56 px high (72 for workers), `--r-2`, `--c-brand` fill, white 17/600 text, full width in forms. At most one per view.
- The Σήμερα hero is the one place it uses `--c-accent` with ink text.
- Pressed: scale .98 and 8 % darker.
- Disabled: `--c-surface-2` with ink-2 text and a reason below it, never a grey button alone.

**Secondary, tertiary and destructive buttons.**
- Secondary: same size, surface fill, a 1.5 px `--c-line-strong` border, ink text.
- Tertiary: brand text only, with a 56 px hit area.
- Destructive: the secondary style with `#6E1708` text and border, plus a confirmation sheet.

**Form field.**
- The label sits above (14/600 ink).
- Input: 56 px, `--r-2`, surface, a 1.5 px `--c-line-strong` border, 17/400 text and 16 px padding.
- Units sit inside the trailing end («στρ.», «kg/στρ.») in ink-2. Number fields use `inputmode="decimal"`.
- Focus: 2 px ink border plus the focus ring. Helper text below in ink-2.
- Error: a 2 px `#6E1708` border and a line with an icon and the reason. Focus goes to the first error.
- «Δεν ξέρω» becomes a 56 px switch row instead of a 13 px checkbox (U8).

**Sheet.**
- A bottom sheet in surface colour, `--r-4` top corners, a 36×5 handle and a maximum of 88 vh.
- Title row: `--t-h2` with a 56 px «×».
- The body scrolls and is a focusable region (UI-06).
- A sticky action bar with a hairline holds the primary and an optional secondary button.
- Scrim `rgba(20,32,26,.40)`; it slides in over `--d-3`.

**Toast.**
- Bottom, above the tab bar, 16 px from the edges.
- `--c-ink` fill with white 16/500 text, `--r-2`, and an optional trailing action («Αναίρεση») in accent on ink (13:1).
- Hides after 4 s, or 6 s with an action. Uses `role="status"`. Never used for errors that need action.

**Banner: Demo.**
- One strip under the app bar, 36 px, `warn` fill, an info icon and 14/600 «Επίδειξη – φανταστικά στοιχεία». Not dismissable.
- After the page scrolls, it collapses into a small `warn` chip in the app bar. It is still always visible, but no longer costs 48 px of every screen.

**Banner: Offline.** An inline `neutral` line under the app bar with a cloud-off icon: «Χωρίς σύνδεση – οι καταγραφές μένουν στο τηλέφωνο». No red, because offline is normal in a field.

**Sync status.** Not a banner. It is a line in the app-bar subtitle: «Συγχρονίστηκε 08:12», or a warn chip «3 καταγραφές περιμένουν αποστολή». A row the server refused gets a `blocked` chip on the row itself, which also fixes the UI-01 contrast.

---

## 4. Migration plan – ordered one-PR slices (≤450 changed lines each)

Every PR includes before/after PNGs at 375 px (and 320 px for text-heavy screens). `check`, Vitest and Playwright WebKit 375 must be green on that exact commit. The changes are visual only: no data, rules, label or SQL changes. Guards land first so the new look cannot drift.

| # | PR | Scope | Lines (est.) |
|---|---|---|---|
| 1 | **Guards before paint** | Extend `tokens.test.ts`/`css-sizes.test.ts` to every `src/ui/**/*.css` (print files allow-listed). Add a no-duplicate custom property test and a usage-level contrast test (every rule that sets both `color` and `background` must resolve to ≥7:1). Today's 55 literals go into a committed baseline that may only shrink (ratchet). First red→green proof: fix UI-01, UI-02 and UI-05. | ~300 |
| 2 | **Tokens v2 (additive)** | Add the `--c-*`, `--t-*`, `--s-*`, `--r-*` and `--d-*` tokens beside the old ones, plus the dark block behind a flag. Point old names at new values only where the role is identical. Dedupe the 22 twin declarations (UI-08). | ~200 |
| 3 | **Type: system stack and scale** | Switch `--font` to the system stack and drop the Commissioner `@font-face` (the wordmark SVG stays outlined). Map `--fs-*` and `--fs-hero…` onto `--t-*`, cap the weight at 700, and add `tabular-nums` on numbers. Saves 83 kB of fonts. Screenshots of the 4 tabs. | ~250 |
| 4 | **Base elements** | `a`/`button` inherit colour, `small` at 14, a global `:focus-visible` ring, Icon stroke 1.75, and dingbats out of i18n strings («✓ ✗ ＋», with el/tr/en/hi in sync). Fixes UI-14 and UI-16. | ~200 |
| 5 | **Card, grouped list, row** | `ds/Surfaces.tsx` and `ds.css`: Card (border, no shadow, radius 16), List and Row with slots. Migrate Άλλα first (a pure list, lowest risk). | ~350 |
| 6 | **App bar and large title** | One `AppBar` (back label = previous screen, ≤2 actions, collapse on scroll). It replaces the forest band and the text «Επιστροφή» rows. The Demo ribbon moves under the bar, and the splash is removed after boot (UI-03). | ~400 |
| 7 | **Tab bar** | One selection signal, single-line labels, 64 px plus safe area, shorter worker-bar labels (U25). | ~150 |
| 8 | **Buttons, chips, fields** | Primary, secondary, tertiary and destructive buttons, filter chips, a form field with units, and the «Δεν ξέρω» switch row. Migrate the harvest form first (most used). | ~420 |
| 9 | **Stat and weather tiles** | `StatTile` with a 7-bar chart and the «σύνολο 7 ημερών» qualifier (U11, UI-18). Weather moves to the top of Σήμερα: one 4-tile row and a 5-day strip (U3, in line with Bora's 2026-11-27 feedback). | ~400 |
| 10 | **Σήμερα re-layout** | Order: weather → «Το πιο σημαντικό» (the single accent CTA) → Κοπή σήμερα (grouped, blocked first, free folded with a count, U21) → «Μην μπείτε σήμερα» (REI from signed labels, U4) → Εργασίες → Αύριο φεύγουν. Remove the duplicate summary tiles at the bottom. Target ≤2.5 screens, with FAB clearance (UI-09). Split into 10a/10b if it exceeds 450 lines. | ~450 |
| 11 | **Crop page** | Compact header (drawing beside the name, Latin in 14 italic), plantings first as rows with chips, an order line for tomorrow, then the advice groups. «άγνωστο» replaces «—». | ~380 |
| 12 | **Parcel page** | The sketch becomes the page header, with crop labels on the parts. Order per U14: Φυτείες → ψεκασμοί/χρονολόγιο → νερό/λίπανση → ΚΑΕΚ/ΟΣΔΕ (folded). «άγνωστο» for Τοπογραφία, Υψόμετρο and ΟΣΔΕ. | ~400 |
| 13 | **Worker screen** | Order: name and date → Σημερινές δουλειές (72 px) → Ελεύθερες (folded) → Σημειώσεις. Language becomes one 72 px row that opens a sheet, and the privacy note a one-time sheet. Add a 72 px deny-list test (UI-04). | ~400 |
| 14 | **Φυτά and Χωράφια lists** | Rows with a crop tile, a status chip, 7-day crates (tabular) and field names (FARK-LISTESI). Parcels: one sketch canvas plus a list. | ~350 |
| 15 | **Sheets, toast, banners** | The sheet spec (handle, focusable body UI-06, sticky action bar), the toast, and the offline and sync lines. | ~300 |
| 16+ | **Long tail** | Αποθήκη, Μητρώο, Παραγγελίες, Ταμείο, settings: one screen per PR onto the same components. Delete each `*-v2.css` file as it empties. Turn dark mode on last, after checking every screen. | ≤450 each |

The order is guards (1) → tokens (2–4) → components on low-risk screens (5–8) → high-traffic screens (9–13) → the rest. Each step is visible to Bora, so he sees progress every few days, and none of them breaks the 7:1, 56/72 px or «άγνωστο» rules.

---

## 5. Mockup

`/tmp/claude-0/-home-user-aloni/12a47fa6-139c-5f71-a98a-0df4dbd0866e/scratchpad/design/mockup-v2.html` shows four 375 px phones side by side, wrapping on narrow windows: Σήμερα, the crop page (Άνηθος), the parcel page (Λάκκα) and the worker screen (Νίκος).
- It uses only the tokens above, with inline SVG icons and no external files.
- Greek strings and numbers are copied from the Demo text dumps. Anything the app does not know is shown as «άγνωστο».
- The «Μην μπείτε» row on Σήμερα is derived from the Demo's own label data. The 30 Οκτ 09:00 Αζοξυστροβίνη spray on Λάκκα shows «είσοδος μετά τις 31 Οκτ, 09:00»; today's 09:00 spray of the same product on Πευκάκια therefore gives 30 Νοε, 09:00. This displays existing label data and introduces no new value.
- New wording in the mockup («Χωρίς αναμονή», «σύνολο 7 ημερών», «Μην μπείτε») follows the usability review's proposals (U11, U13, U4). It needs the usual i18n PRs in el/tr/en/hi.

## Sources

- Apple HIG, accessibility (44×44 pt minimum): https://developer-rno.apple.com/design/human-interface-guidelines/foundations/accessibility
- Apple, formatting content tips: https://developer.apple.com/design/tips
- MacRumors, iOS 15 Weather (modular cards): https://www.macrumors.com/guide/ios-15-weather-app/
- 9to5Mac, iOS 15 Weather hands-on: https://9to5mac.com/2021/09/24/ios-15-weather-app-hands-on/
- Linear, "Behind the latest design refresh": https://linear.app/now/behind-the-latest-design-refresh
- Things design study (neutral surface, sparing colour): https://blakecrosley.com/guides/design/things
- fieldmargin (map plus team jobs): https://apps.apple.com/gb/app/fieldmargin/id1096607801
- Farmable (spray/harvest logging, crews): https://apps.apple.com/us/app/farmable-farm-manager-app/id1456760199
- Glove-friendly targets and sun contrast (practitioner guide): https://thisisglance.com/learning-centre/how-should-i-design-apps-for-construction-workers
- Target size discussion (WCAG 2.5.5): https://adrianroselli.com/2019/06/target-size-and-2-5-5.html

## Renders of the mockup

- `scratchpad/design/mockup-v2-preview.png`: the four phones at a 1640 px window, with each phone's first screen.
- `scratchpad/design/mockup-v2-fulllength.png`: every screen at full length.
- `scratchpad/design/mockup-v2-phone{1..4}.png`: one file per phone.
- `scratchpad/design/mockup-v2-phone1-dark.png`: Σήμερα in the optional dark theme.

Checks: no horizontal overflow in any phone (scrollWidth 375 = clientWidth), zero page errors, and no inline `style=` attributes.
