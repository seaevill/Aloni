// lp-30: the columns of every server table, read from the SQL migrations as text (no database needed), and the comparison with what the phone writes.
// This is the check that runs on EVERY pull request (in the Vitest step). supabase/tests/contract.sh compares the same file with the real tables, but only when SQL changes.

export type Columns = Record<string, string[]>;

/** Blank the inside of every '…' string and every $tag$…$tag$ body, and drop comments, so that commas and semicolons inside them cannot split a statement. */
function mask(sql: string, keepStrings: boolean): string {
  let out = '';
  for (let i = 0; i < sql.length;) {
    const c = sql[i];
    if (c === '-' && sql[i + 1] === '-') { while (i < sql.length && sql[i] !== '\n') i++; continue; }
    if (c === '/' && sql[i + 1] === '*') { const e = sql.indexOf('*/', i + 2); i = e < 0 ? sql.length : e + 2; continue; }
    if (c === "'") {
      let j = i + 1;
      while (j < sql.length) { if (sql[j] === "'") { if (sql[j + 1] === "'") { j += 2; continue; } break; } j++; }
      out += keepStrings ? sql.slice(i, j + 1) : "''"; i = j + 1; continue;
    }
    if (c === '$') {
      const m = /^\$([A-Za-z_]*)\$/.exec(sql.slice(i, i + 40));
      if (m) { const e = sql.indexOf(m[0], i + m[0].length); if (e >= 0) { out += keepStrings ? sql.slice(i, e + m[0].length) : "''"; i = e + m[0].length; continue; } }
    }
    out += c; i++;
  }
  return out;
}

/** Split at the commas that are not inside brackets. */
function topLevel(text: string): string[] {
  const parts: string[] = []; let depth = 0; let cur = '';
  for (const ch of text) {
    if (ch === '(' || ch === '[') depth++; else if (ch === ')' || ch === ']') depth--;
    if (ch === ',' && depth === 0) { parts.push(cur.trim()); cur = ''; } else cur += ch;
  }
  if (cur.trim()) parts.push(cur.trim());
  return parts;
}

const name = (s: string): string => s.replace(/^public\./i, '').replace(/"/g, '');
const NOT_A_COLUMN = /^(constraint|primary|foreign|unique|check|exclude|like)\b/i;
const NAME = '(?:public\\.)?"?([a-z_][a-z0-9_]*)"?';

/** The actions of one `alter table T <a>, <b>` applied to the column map. Returns how many `add column` actions it saw. */
function alter(cols: Map<string, Set<string>>, table: string, actions: string): number {
  const set = cols.get(table);
  if (!set) throw new Error(`alter table ${table}: no such table in the migrations read so far`);
  let adds = 0;
  for (const a of topLevel(actions)) {
    let m: RegExpExecArray | null;
    if ((m = new RegExp(`^add\\s+column\\s+(?:if\\s+not\\s+exists\\s+)?"?([a-z_][a-z0-9_]*)"?`, 'i').exec(a))) { set.add(m[1].toLowerCase()); adds++; }
    else if ((m = /^drop\s+column\s+(?:if\s+exists\s+)?"?([a-z_][a-z0-9_]*)"?/i.exec(a))) set.delete(m[1].toLowerCase());
    else if ((m = /^rename\s+column\s+"?([a-z_][a-z0-9_]*)"?\s+to\s+"?([a-z_][a-z0-9_]*)"?/i.exec(a))) { set.delete(m[1].toLowerCase()); set.add(m[2].toLowerCase()); }
    else if (/^rename\s+to\b/i.test(a)) throw new Error(`alter table ${table}: a table rename is not understood by this reader`);
  }
  return adds;
}

/**
 * The columns of every table, after all the migrations (given in order) were applied. Understands create table, alter table add / drop / rename column, and the
 * `foreach t in array array['a','b'] loop execute format('alter table %I add column …', t)` form of 0006 / 0010. It FAILS (never guesses) on anything else that adds a
 * column: the number of `add column` and `create table` words in the text must equal the number it applied.
 */
export function readColumns(migrations: string[]): Columns {
  const cols = new Map<string, Set<string>>();
  let words = 0; let applied = 0;
  const count = (text: string, re: RegExp): number => (text.match(re) ?? []).length;
  for (const raw of migrations) {
    let text = mask(raw, true);   // comments gone, strings kept
    words += count(text, /\badd\s+column\b/gi) + count(mask(raw, false), /\bcreate\s+table\b/gi);
    // a loop over a fixed list of tables becomes one plain statement per table, at the place where the loop stands (so drops and renames keep their order)
    const expandLoop = (v: string, list: string, loopBody: string): string => {
      const tables = [...list.matchAll(/'([a-z_0-9]+)'/gi)].map((t) => t[1]);
      let sql = '';
      for (const ex of loopBody.matchAll(/execute\s+format\(\s*'alter table %I\s+((?:[^']|'')*)'\s*,\s*(\w+)\s*\)/gi)) {
        if (ex[2] !== v) continue;
        const actions = ex[1].replace(/''/g, "'");
        applied -= count(actions, /\badd\s+column\b/gi) * (tables.length - 1);   // counted once per statement written, not once per table
        for (const t of tables) sql += `alter table ${t} ${actions};\n`;
      }
      return sql;
    };
    text = text.replace(/do\s+\$\$([\s\S]*?)\$\$/gi, (doBlock: string, inner: string) => [...inner.matchAll(/foreach\s+(\w+)\s+in\s+array\s+array\[([^\]]*)\]\s*loop([\s\S]*?)end\s+loop/gi)].map((m) => expandLoop(m[1], m[2], m[3])).join('') || doBlock);
    for (const s of mask(text, false).split(';')) {
      const c = /^\s*create\s+table\s+(?:if\s+not\s+exists\s+)?(?:public\.)?"?([a-z_][a-z0-9_]*)"?\s*\(([\s\S]*)\)\s*$/i.exec(s);
      if (c) {
        const set = new Set<string>();
        for (const item of topLevel(c[2])) if (!NOT_A_COLUMN.test(item)) set.add(name(item.split(/\s+/)[0]).toLowerCase());
        cols.set(c[1].toLowerCase(), set); applied++; continue;
      }
      if (/^\s*create\s+table\b/i.test(s)) throw new Error(`a create table this reader does not understand: ${s.trim().slice(0, 80)}`);
      const a = new RegExp(`^\\s*alter\\s+table\\s+(?:only\\s+)?(?:if\\s+exists\\s+)?${NAME}\\s+([\\s\\S]*)$`, 'i').exec(s);
      if (a) applied += alter(cols, a[1].toLowerCase(), a[2]);
    }
  }
  if (words !== applied) throw new Error(`the reader applied ${applied} column additions / table creations but the migrations contain ${words}: some DDL is written in a form it does not understand`);
  return Object.fromEntries([...cols].map(([t, s]) => [t, [...s].sort()]));
}

/** Columns only the server writes: a phone that sends one is wrong (the same list as supabase/tests/contract.sh). */
export const SERVER_OWNED = ['server_seq', 'sync_xid', 'hash', 'prev_hash', 'created_by', 'received_at', 'assigned_to', 'done_by', 'chain_no'];
/** Phone table name → server table name. */
export const serverTable = (t: string): string => (t === 'settings' ? 'farm_settings' : t);

export interface ContractInput {
  phone: Columns;            // the fields of every record the phone writes (supabase/tests/phone-columns.json, plus the 0042 pending file)
  server: Columns;           // the columns of the server tables (readColumns)
  dexie: Record<string, string[]>;   // table → the fields Dexie indexes (its key and indexes)
  syncedTables: string[];    // the Dexie tables the app syncs (FARM_TABLES)
  localOnly: Record<string, string>; // synced-list tables the phone never writes to the server, with the reason
  oneToMany: Record<string, string[]>;   // `table.field` the phone holds in one field and the server in several columns
  baseline: Columns;         // supabase/tests/server-only-columns.json: the server columns the phone does not write, as reviewed at the last deliberate change
}

/** Per table, the server columns that no phone record carries (server-owned ones and the expansions of oneToMany left out). */
export function unwritten(i: Pick<ContractInput, 'phone' | 'server' | 'oneToMany'>): Columns {
  const out: Columns = {};
  for (const t of Object.keys(i.phone).filter((k) => k !== '__op_fields')) {
    const s = i.server[serverTable(t)] ?? [];
    const covered = new Set([...i.phone[t], ...Object.entries(i.oneToMany).filter(([k]) => k.startsWith(`${t}.`)).flatMap(([, v]) => v)]);
    const left = s.filter((c) => !covered.has(c) && !SERVER_OWNED.includes(c));
    if (left.length) out[t] = left;
  }
  return out;
}

/** Every difference between the phone and the server, as a sentence each. Empty = the contract holds. */
export function compareContract(i: ContractInput): string[] {
  const out: string[] = [];
  const phoneTables = Object.keys(i.phone).filter((t) => t !== '__op_fields');
  for (const t of i.syncedTables) if (!i.phone[t] && !i.localOnly[t]) out.push(`${t}: a synced table with no entry in the phone contract (and not listed as local only)`);
  for (const t of Object.keys(i.localOnly)) if (i.phone[t] || !i.syncedTables.includes(t)) out.push(`${t}: listed as local only, but it is ${i.phone[t] ? 'in the phone contract' : 'not a synced table'}`);
  for (const t of phoneTables) {
    const s = i.server[serverTable(t)];
    if (!s) { out.push(`${t}: the phone writes a table the server does not have (${serverTable(t)})`); continue; }
    for (const k of i.phone[t]) {
      if (SERVER_OWNED.includes(k)) out.push(`${t}.${k}: server-owned, but the phone sends it`);
      if (!s.includes(k) && !i.oneToMany[`${t}.${k}`]) out.push(`${t}.${k}: the phone writes it, the server table ${serverTable(t)} has no such column`);
    }
  }
  for (const [k, to] of Object.entries(i.oneToMany)) for (const c of to) if (!i.server[serverTable(k.split('.')[0])]?.includes(c)) out.push(`${k}: expands to ${c}, which the server table does not have`);
  // a server column the phone does not write: a NEW one is a difference to look at (a column added on the server and forgotten on the phone, like bbch and prescription_no once were);
  // the ones already known are the committed baseline, which must also shrink when the phone starts writing one
  const now = unwritten(i);
  for (const [t, cols] of Object.entries(now)) for (const c of cols) if (!i.baseline[t]?.includes(c)) out.push(`${t}.${c}: a server column the phone never writes, and not in the reviewed baseline (write it on the phone, or review it into server-only-columns.json)`);
  for (const [t, cols] of Object.entries(i.baseline)) for (const c of cols) if (!now[t]?.includes(c)) out.push(`${t}.${c}: in the baseline of unwritten columns, but the phone writes it now or the server no longer has it (remove it from server-only-columns.json)`);
  for (const [t, keys] of Object.entries(i.dexie)) {
    if (!i.syncedTables.includes(t) || i.localOnly[t] || !i.phone[t]) continue;
    for (const k of keys) if (k !== 'legacy_id' && !i.phone[t].includes(k)) out.push(`${t}: Dexie indexes "${k}", which is not a field the phone writes`);
  }
  return out;
}

/** UPDATE_CONTRACT=1 rewrites committed contract files; CI must never rewrite what it is supposed to check (a failing run would turn green by itself). */
export function updateAllowed(env: Record<string, string | undefined> = process.env): boolean {
  if (!env.UPDATE_CONTRACT) return false;
  if (env.CI) throw new Error('UPDATE_CONTRACT is not allowed when CI is set: the contract files are updated by hand, reviewed in the diff, and committed');
  return true;
}

/** The fields a builder writes with every optional box filled in that the committed phone contract does not list (empty = complete). */
export function missingFromPhone(phone: Columns, full: Columns): string[] {
  return Object.entries(full).flatMap(([t, keys]) => keys.filter((k) => !phone[t]?.includes(k)).map((k) => `${t}.${k}`));
}
