# Aloni / Αλώνι (geçici ad)

Field-management app (installable PWA) for a leafy-greens grower on the Megara plain, Greece. **Aloni is a provisional name** (see `docs/DECISIONS.md`); the repository was renamed from SunField to Aloni on 2026-11-17. Earlier documents may still say FieldWise or SunField.

**Türkçe:** Megara'daki yeşillik üretimi için tarla yönetim uygulaması. Ad **geçici**: Aloni / Αλώνι. Kod yazımı başladı: M0 (uygulama kabuğu, demo çiftlik, CI, SQL şeması) birleşti; M1 (güvenlik bariyerleri, Yunanca metinler, kayıt ekranları) devam ediyor.

## Start here

| | |
|---|---|
| `CLAUDE.md` | Working rules for Claude Code (read first) |
| `CODING_STANDARDS.md` | Each safety rule and the mechanism that enforces it |
| `docs/PROJECT-HISTORY.md` | The whole story, from the paper order notebook to the Phase-1 plan |
| `docs/plan/TECH-SPEC.md` | Phase-1 architecture, data model, milestones |
| `docs/plan/RULES.md` | Agronomic rule catalogue |
| `docs/plan/COSTS-COMPLIANCE.md` | Costs and EU/Greek compliance (Turkish) |
| `docs/milestones/` | Plans per milestone (`M0.md`, `M1.md`, `M2.md` notes) |
| `docs/DECISIONS.md` | Every decision with its date, newest first |
| `docs/i18n/glossary-el.md` | Greek UI glossary and style |
| `RUNBOOK.md` | One-page guide for Bora (Turkish) |
| `reference/` | Read-only: the clickable prototype, the Κλούβες order app, images |

## Running the e2e tests locally (`npm run e2e` in `app/`)

Each checkout starts its own two preview servers on a pair of ports derived from its path (12000-31999), so parallel worktrees never test each other's build; a busy port fails loudly and an existing server is never reused. Override with `E2E_APP_PORT` / `E2E_LIVE_PORT`; `PW_REUSE_SERVER=1` is the explicit opt-in to reuse. CI keeps 4173 / 4174. Never hard-code a port in a test: use `baseURL`.

## Local measuring tool: `npm run ui-scan`

Run from `app/`. It builds the app, serves `dist/` on port 7852 (`UI_SCAN_PORT` to change) and walks the season Demo (fixed clock) through Σήμερα, Χωράφια, a crop page, Παραγγελίες, Άλλα and the worker view (Greek and Hindi) at 320, 375, 390, 430 (iPhone Pro Max class) and 768 px. Per screen and width it prints one Markdown table (also `app/ui-scan.md`, git-ignored): sideways overflow, targets under 44 px, text under 14 px (worker 16 px, Hindi 18 px), axe serious/critical count, page height. Paste the table into a PR body. It is a report, not a test: it asserts nothing, is not part of CI, and exits 1 only if the run itself breaks. Without WebKit use `PW_BROWSER=chromium PW_CHROMIUM_PATH=<chrome>`.

For before/after evidence run it twice with `UI_SCAN_SHOTS=<dir>` (e.g. `UI_SCAN_SHOTS=/tmp/before npm run ui-scan`, then `/tmp/after`; `UI_SCAN_SHOTS=1` uses the git-ignored `app/ui-scan-shots/`). Besides the table it then saves one full-page PNG per screen at 320, 375, 390 and 430 px, named `<screen-slug>-<width>.png` (`today`, `parcels`, `crop-spinach`, `orders`, `more`, `worker`, `worker-hi`). Without the variable nothing but `ui-scan.md` is written; screenshots are never committed.

## Status (2026-11-17)

- **M0 done** (merged): app shell, five tabs, Demo farm import, CI, SQL migrations (written, **not applied anywhere**).
- **M1 in progress**: guardrails, Greek copy, legal drafts, then local records (parcels, plantings, products and label uses, stock, soil/water). See `docs/milestones/M1.md`.
- **Not yet created:** Cloudflare and Supabase accounts (Bora's step), so there is no phone-installable URL yet.
- All farm data in `reference/` and the Demo farm is **sample data**.
