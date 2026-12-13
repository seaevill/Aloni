import 'fake-indexeddb/auto';
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { AppDB, FARM_TABLES } from '../../src/db/schema';
import { compareContract, readColumns, unwritten, type ContractInput, type Columns } from '../helpers/column-contract';

// lp-30: the phone ↔ server column contract, checked on every pull request with no database. Three places have to agree for every synced table: what the phone
// writes (phone-columns.json, produced by the app's real builders by phone-contract.test.ts), Dexie (the tables and the fields it indexes) and the columns the SQL
// migrations leave on the server. A difference is a red test. supabase/tests/contract.sh compares the same file with the REAL tables, but only runs when SQL changes.
// After a deliberate change:  UPDATE_CONTRACT=1 npx vitest run tests/unit/column-contract.test.ts   (rewrites supabase/tests/server-only-columns.json; read the diff).
const TESTS = new URL('../../../supabase/tests/', import.meta.url);
const MIGRATIONS = new URL('../../../supabase/migrations/', import.meta.url);
const BASELINE = new URL('server-only-columns.json', TESTS);
const json = (f: string): Columns => JSON.parse(readFileSync(new URL(f, TESTS), 'utf8')) as Columns;
const sql = (): string[] => readdirSync(MIGRATIONS).filter((f) => f.endsWith('.sql')).sort().map((f) => readFileSync(new URL(f, MIGRATIONS), 'utf8'));

// not in phone-columns.json: no builder writes these to the outbox today (the phone only reads or shows them)
const LOCAL_ONLY = {
  water_tests: 'no phone builder writes it (only soil_tests is written)',
  orders_weekly: 'prototype/demo table, never written to the outbox',
  alerts: 'prototype/demo table, never written to the outbox',
  recommendations: 'prototype/demo table, never written to the outbox',
};
// one field on the phone, several columns on the server: apply_ops translates it (normalize_label_row); the same exception contract.sh makes
const ONE_TO_MANY = { 'label_uses.sign_off': ['sign_off_by', 'sign_off_on', 'sign_off_fingerprint'] };

function real(): ContractInput {
  const phone = json('phone-columns.json');
  // the 0042 records are not folded into phone-columns.json yet (phone-columns.pending-0042.json): they are part of the contract all the same
  const { parcels_extra: kaek, ...pending } = json('phone-columns.pending-0042.json');
  phone.parcels = [...phone.parcels, ...kaek].sort();
  Object.assign(phone, pending);
  const dexie = Object.fromEntries(new AppDB('contract').tables.map((t) => [t.name, [t.schema.primKey.name, ...t.schema.indexes.map((x) => x.name)]]));
  return { phone, server: readColumns(sql()), dexie, syncedTables: [...FARM_TABLES], localOnly: LOCAL_ONLY, oneToMany: ONE_TO_MANY, baseline: JSON.parse(readFileSync(BASELINE, 'utf8')) as Columns };
}
const clone = <T>(x: T): T => JSON.parse(JSON.stringify(x)) as T;

describe('phone ↔ server column contract (Dexie, phone-columns.json, SQL migrations)', () => {
  it('the three agree: no difference', () => {
    const i = real();
    if (process.env.UPDATE_CONTRACT) writeFileSync(BASELINE, `{\n${Object.entries(unwritten(i)).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n')}\n}\n`);
    expect(compareContract({ ...i, baseline: JSON.parse(readFileSync(BASELINE, 'utf8')) as Columns })).toEqual([]);
  });

  it('the SQL reader sees the columns the app is known to rely on (a reader that finds nothing would pass everything)', () => {
    const s = real().server;
    expect(s.job_spray).toEqual(expect.arrayContaining(['bbch', 'prescription_no', 'device_id', 'sprayed_at']));   // create table + the 0006 loop over nine tables
    expect(s.label_uses).toEqual(expect.arrayContaining(['rei_hours', 'sign_off_by']));                            // a renamed column (rei_h → rei_hours)
    expect(s.label_uses).not.toContain('rei_h');
    expect(s.stock_lots).not.toContain('deleted_at');                                                              // a dropped column
    expect(s.parcels).toContain('kaek');                                                                           // 0042
    expect(Object.keys(s).length).toBeGreaterThan(35);
  });

  describe('escapes: a deliberately broken column is red', () => {
    it('the phone writes a field the server table does not have', () => {
      const i = real(); i.phone.job_spray.push('bbch_typo');
      expect(compareContract(i)).toEqual(['job_spray.bbch_typo: the phone writes it, the server table job_spray has no such column']);
    });
    it('a column added on the server and forgotten on the phone (the bbch / prescription_no case)', () => {
      const i = real(); i.server.job_spray.push('new_label_field');
      expect(compareContract(i)).toEqual([expect.stringContaining('job_spray.new_label_field: a server column the phone never writes')]);
    });
    it('the phone stopped writing a column the baseline lists as unwritten → the baseline is stale', () => {
      const i = real(); i.phone.job_spray.push('bbch');
      expect(compareContract(i)).toEqual([expect.stringContaining('job_spray.bbch: in the baseline of unwritten columns')]);
    });
    it('a field the phone writes loses its column in the SQL (the migration text is broken on purpose)', () => {
      const text = sql().map((m) => m.replace('alter table label_uses rename column rei_h to rei_hours;', ''));
      expect(text.join()).not.toEqual(sql().join());
      const i = { ...real(), server: readColumns(text) };
      expect(compareContract(i)).toContain('label_uses.rei_hours: the phone writes it, the server table label_uses has no such column');
    });
    it('a synced Dexie table nobody wrote down; a table the server lacks; a server-owned field; an index that is not a phone field', () => {
      const a = real(); a.syncedTables.push('brand_new_table');
      expect(compareContract(a)).toEqual(['brand_new_table: a synced table with no entry in the phone contract (and not listed as local only)']);
      const b = real(); b.phone.ghost = ['id']; b.dexie.ghost = ['id'];
      expect(compareContract(b)).toEqual(['ghost: the phone writes a table the server does not have (ghost)']);
      const c = real(); c.phone.jobs.push('server_seq');
      expect(compareContract(c)).toContain('jobs.server_seq: server-owned, but the phone sends it');
      const d = real(); d.dexie.job_spray.push('ghost_id');
      expect(compareContract(d)).toEqual(['job_spray: Dexie indexes "ghost_id", which is not a field the phone writes']);
    });
    it('a local-only table that the phone does start to write must leave the local-only list', () => {
      const i = real(); i.phone.water_tests = ['id'];
      expect(compareContract(i)).toContain('water_tests: listed as local only, but it is in the phone contract');
    });
  });

  describe('the SQL reader refuses what it cannot read', () => {
    const base = 'create table t (id uuid primary key, a text, b int, constraint c check (a in (\'x\',\'y\')), unique (a, b));\n';
    it('create table, add / drop / rename column, a loop over a table list, comments', () => {
      const c = readColumns([base + "-- alter table t add column nope text;\nalter table t add column c text, drop column b, rename column a to a2;\ndo $$ declare x text; begin foreach x in array array['t'] loop execute format('alter table %I add column d text, add column e text', x); end loop; end $$;"]);
      expect(c.t).toEqual(['a2', 'c', 'd', 'e', 'id']);
    });
    it('an add column it cannot place (a loop over a computed list) throws instead of being skipped', () => {
      expect(() => readColumns([base + "do $$ declare x text; begin for x in select relname from pg_class loop execute format('alter table %I add column q text', x); end loop; end $$;"])).toThrow(/some DDL is written in a form it does not understand/);
    });
    it('a column added to a table that was never created throws', () => {
      expect(() => readColumns(['alter table nowhere add column q text;'])).toThrow(/no such table/);
    });
  });
});
