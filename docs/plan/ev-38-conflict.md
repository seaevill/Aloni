# ev-38: two phones, one record (design note)

Status: proposal for Bora, 2026-12-02. Item ev-38 (P0 of the second audit, scenarios D-01..D-07). Tests: `supabase/tests/ev38_two_devices.sql`, `ev38_concurrency.sh`, `ev38_legacy_hash.sh`, `app/tests/unit/ev38-two-phones.test.ts`.

## What really happens (measured, not assumed)
- `apply_one` (0012) writes the **whole row** the phone sends and empties every nullable column the phone left out. The phone's row is its copy from its last pull plus its own edit.
- So when A (renames) and B (changes the area) both work offline from the same version, the second to arrive puts the first one's old value back. Both are answered `applied`; the chip says all is well. Same for a stale re-send that brings an archived parcel or roster worker back (D-03, same root as PR #922 S-01).
- TECH-SPEC:149 promises «per-field last-writer-wins, the lost value goes to audit_log». Reality: whole-row last-writer-wins. The lost value is not gone: it sits in `parcels/plantings.edits[].before` and `audit_log.old_row` (owner-readable), but nobody is told.
- Every change of a row, by anyone (a phone, a trigger, an RPC), gets a new `server_seq` (0001 `set_server_seq`). That is a ready-made row version.
- Already safe by construction: `job_spray`, `job_harvest`, `stock_movements`, `stock_lots`, `observations`, `label_approvals`, `media` are append-only at the database level (`forbid_change`); a correction is a new row. A resend is caught by `applied_ops` (`duplicate`; same op_id with other content is refused). D-04 stays green. Only **mutable** records are exposed: parcels, plantings, crops, products, unsigned label uses, workers, jobs, tests, day notes, owner records.

## Options (on this schema)
| | What it needs | Fixes | Does not fix / risk |
|---|---|---|---|
| **1. Version check** (`base` = last seen `server_seq`; refuse if the row moved) | One check in `apply_one`, `seq` in the answer, phone sends `base` | D-01, D-02, D-03 (all of them are «the row moved since this phone saw it»). Refusal uses the existing refused mark. | The second phone's change is **refused, not merged**: the owner redoes it. Chained ops of one phone need the new `seq`. |
| **2. Field-level merge** (send only changed fields; merge if disjoint) | Per-field change tracking on every mutable table, a base copy of the row, rules for «dependent» fields (area vs outline, status vs archive) | D-01 without asking anyone | Needs a version check anyway to know what is «disjoint»; wrong merges are silent again; far more SQL. Not minimal. |
| **3. Append-only events + idempotency** | Already the model for spray, harvest, stock, observations | D-04 | Parcels, plantings, products, workers are state, not events: turning them into event logs is a rewrite. |
| **4. Conflict screen** (show both values, owner picks) | UI, both versions kept somewhere | The human step after 1 | Needs 1 first. Today's «refused» card + «redo» is the small version of it. Build it only if refusals turn out to be frequent. |

## Recommendation
**Option 1, in three small steps; options 3 (kept) and 4 (later, only if needed).**
1. **PR B (this one, SQL 0044 + design note + tests):** `update` ops may carry `base`; a row that moved is refused (`40001`, «conflict: …», nothing written, not recorded as applied; the row is locked while checked, so two simultaneous phones cannot both pass). Applied ops answer with `seq`, and so does a re-sent one (`duplicate` + the `seq` that op produced, kept in `applied_ops.seq`; `null` for an op applied before 0044): after a lost answer the phone still learns the right `base` for its next edit, and never the row's current version (that could hide another phone's change). `base` is outside the payload hash, so a resend stays `duplicate`; an op that the OLD server applied while carrying `base` was stored under the old hash (the whole op), so a resend is checked against both (`ev38_legacy_hash.sh`: applied before 0044, re-sent after). No `base` = old behaviour.
2. **PR C (phone, no SQL):** keep the version of each row (device-local, set by every pull, never backed up), send it as `base`, send at most one op per row per call and set the next op's `base` from the answer's `seq`, show a `40001` refusal in plain words («changed on another phone: your change was not saved, open the record and do it again»; reuse the refused card/mark). **Order: 0044 must be APPLIED before PR C is merged and deployed.** Reason: a PR C phone on a server that still lacks 0044 can lose the answer to an op that was applied, pull, and re-send the same op with a refreshed `base`. The old server hashes the whole op (`base` included), so the hash differs and the op is refused with 23505 although it was applied. 0044 alone is harmless without PR C.
3. **PR D (later SQL, only after every phone sends `base`):** make `base` mandatory for updates; drop the legacy path.

## What changes for Bora
Nothing until PR C ships. After it: if two phones changed the same record, the second one's change is **not** applied and the phone says so in red; the first change is safe. Before this, the second silently erased the first. No data is migrated.

## Known limits (honest list)
- **Legacy phones** (no `base`) and ops already queued before the phone update still overwrite. Pinned by test D-10; PR D closes it.
- A refusal is conservative: any change of the row since the phone's pull counts, even one to an unrelated field (D-01 is a refusal, not a merge). A second phone must pull, look and redo.
- `farm_settings` (owner settings, one key per row) are not versioned: last writer wins. One owner, low risk.
- Changes made by the server itself (e.g. «Έγινε» updating a job) also move the version: a stale phone is refused, which is wanted.
- `bump_sync_generation()` (after an in-place restore) re-stamps every row: phones must pull before their next edit; a pull `reset` does that.
- The server cannot tell a lying phone from an honest one: `base` is conflict evidence, not a security boundary (RLS, the PHI/REI gates and append-only rules are unchanged).
- Observation pushes by a **worker** are refused by `apply_ops` even while active (`ON CONFLICT` needs SELECT; `observations_select` is owner-only). Separate item.

## Rollback
0044 changes two functions, adds one nullable column (`applied_ops.seq`) and one helper function. Roll forward with a new file that re-creates `apply_one` as in 0012 and `apply_ops` as in 0010 (with `set search_path = public, private`, as 0019 left them), then drops `private.note_op_seq(uuid, bigint)` and the column `applied_ops.seq`. No policy changes; the stored seq values are only a convenience, nothing to migrate back.
