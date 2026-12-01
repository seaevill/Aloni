// QA mock backend (route interception, nothing leaves the machine). Same contract as app/tests/e2e/helpers/mock-server.ts, plus: a call log,
// CORS headers (the app on :4813 calls the hard-coded mock URL on :4174), fault modes (500 / hang / apply-then-hang), and a WHOLE-ROW update like apply_one (0012:66-74).
import type { BrowserContext, Page, Route } from '@playwright/test';

export type Row = Record<string, unknown>;
export interface Op { op_id: string; farm_id: string; table: string; row_id: string; op: string; row: Row; at: string; group_id?: string }
export type Mode = 'ok' | '500' | 'hang' | 'apply-then-hang';

const CORS = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET,POST,PATCH,OPTIONS' };
export const json = (body: unknown, status = 200) => ({ status, contentType: 'application/json', headers: CORS, body: JSON.stringify(body) });

export class Server {
  rows = new Map<string, { table: string; row: Row; seq: number }>(); seq = 0;
  mode: Mode = 'ok';
  /** every apply_ops call as it arrived: the ops it carried, and what happened */
  calls: Array<{ at: number; who: string; outcome: Mode | 'ok'; ops: Op[] }> = [];
  /** op_ids that were APPLIED (each should appear once; a repeat would be answered «duplicate» by the real server) */
  applied: string[] = [];
  rpcs: Array<{ who: string; name: string; args: Row }> = [];
  hung: Route[] = [];
  put(table: string, row: Row): void { this.rows.set(`${table}:${String(row.id)}`, { table, row, seq: (this.seq += 1) }); }
  all(table: string): Row[] { return [...this.rows.values()].filter((r) => r.table === table).map((r) => r.row); }
}

export async function mockFor(target: BrowserContext | Page, srv: Server, who: string, email = 'bora@example.org'): Promise<void> {
  const grant = { access_token: `a-${who}`, refresh_token: `r-${who}`, expires_in: 3600, user: { id: 'u-owner', email } };
  await target.route('**/mock/**', async (r) => {
    const req = r.request();
    if (req.method() === 'OPTIONS') return r.fulfill({ status: 204, headers: CORS });
    const url = new URL(req.url()); const path = url.pathname.replace(/^\/mock/, '');
    if (path === '/auth/v1/otp') return r.fulfill(json({}));
    if (path === '/auth/v1/verify' || path === '/auth/v1/token') return r.fulfill(json(grant));
    if (path.startsWith('/rest/v1/farm_members')) return r.fulfill(json([]));
    if (path === '/rest/v1/rpc/accept_invitation') return r.fulfill(json({ code: 'P0002', message: 'there is no open invitation' }, 404));
    if (path === '/rest/v1/rpc/apply_ops') {
      const ops = (JSON.parse(req.postData() ?? '{}') as { p_ops: Op[] }).p_ops;
      const mode = ops.length ? srv.mode : 'ok';
      srv.calls.push({ at: Date.now(), who, outcome: mode, ops });
      if (mode === '500') return r.fulfill(json({ message: 'boom' }, 500));
      if (mode === 'hang') { srv.hung.push(r); return; }                      // never answered: the phone must give up by itself
      const answers = ops.map((o) => {
        const key = `${o.table === 'settings' ? 'farm_settings' : o.table}:${String(o.row.id ?? o.row.key)}`;
        const dup = srv.applied.includes(o.op_id);
        if (!dup) {
          srv.applied.push(o.op_id);
          if (o.op === 'insert' && srv.rows.has(key)) { /* on conflict (id) do nothing */ } else srv.put(o.table === 'settings' ? 'farm_settings' : o.table, o.row);   // update = the WHOLE row replaces the server's (apply_one)
        }
        return { op_id: o.op_id, status: dup ? 'duplicate' : 'applied' };
      });
      if (mode === 'apply-then-hang') { srv.hung.push(r); return; }           // applied on the server, but the answer never reaches the phone
      return r.fulfill(json(answers));
    }
    if (path.startsWith('/rest/v1/rpc/')) {
      const name = path.slice('/rest/v1/rpc/'.length);
      if (name === 'pull') {
        const rows = [...srv.rows.values()].map((x) => ({ table: x.table, x: '5', seq: x.seq, row: x.row }));
        return r.fulfill(json({ rows, more: false, reset: false, cursor: { x: '9', s: srv.seq, g: 'g1', v: 'owner' } }));
      }
      if (name === 'farm_weather') return r.fulfill(json([]));
      srv.rpcs.push({ who, name, args: JSON.parse(req.postData() ?? '{}') as Row });
      return r.fulfill(json({ status: 'ok' }));
    }
    if (path.startsWith('/storage/')) return r.fulfill({ status: 200, headers: CORS, body: '' });
    return r.fulfill(json([]));
  });
}

/** Reads one object store of the app's IndexedDB. */
export const idbAll = (page: Page, store: string) => page.evaluate((s) => new Promise<Row[]>((res, rej) => {
  const r = indexedDB.open('aloni'); r.onerror = () => rej(new Error('open'));
  r.onsuccess = () => { const q = r.result.transaction(s).objectStore(s).getAll(); q.onsuccess = () => { r.result.close(); res(q.result as Row[]); }; };
}), store);

export async function seedOwnerSettings(page: Page, migration = '0041'): Promise<void> {
  await page.evaluate((m) => new Promise<void>((done) => {
    const r = indexedDB.open('aloni');
    r.onsuccess = () => { const tx = r.result.transaction('settings', 'readwrite'); const s = tx.objectStore('settings');
      s.put({ key: 'controller', value: { name: 'Test Owner', address: 'Test street 1', phone: '210' } }); s.put({ key: 'business', value: { vat_id: '123456789', farm_name: 'Test farm' } });
      s.put({ key: 'readiness', value: { migration: m, advisor: true } }); s.put({ key: 'last_backup_at', value: new Date().toISOString() });
      tx.oncomplete = () => { r.result.close(); done(); }; };
  }), migration);
}
