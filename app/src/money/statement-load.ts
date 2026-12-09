import { parseWhole } from '@aloni/rules-core';
import type { AppDB } from '../db/schema';
import { loadMoney } from './ledger';
import { statement, type Delivery, type StatementResult } from './statement';

/** The thin reader for `statement`: ONE farm's customer orders (open, not deleted, not cancelled) and ONE farm's ledger. Both reads are keyed by the farm id, so the Demo farm and the real farm never meet. */
export async function loadStatement(db: AppDB, farmId: string, customer: string, from: string, to: string): Promise<StatementResult> {
  const crops = new Map((await db.crops.where('farm_id').equals(farmId).toArray()).map((c) => [c.id, String(c.slug ?? '')]));
  const deliveries: Delivery[] = [];
  for (const r of await db.customer_orders.where('farm_id').equals(farmId).toArray()) {
    const n = parseWhole<'Crates'>(String(r.crates_str ?? ''));
    if (r.customer_id !== customer || r.deleted_at || r.status === 'cancelled' || !n.known || n.value <= 0) continue;
    deliveries.push({ when: String(r.for_day), crop: crops.get(String(r.crop_id)) ?? '', crates: n.value });
  }
  return statement({ customer, from, to, deliveries, ledger: await loadMoney(db, farmId) });
}
