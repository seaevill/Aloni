import { CATALOG, cropRow } from '../../src/crops/catalog';
import { buildLabelUse, supersede, withSignOff } from '../../src/labels/label-use';
import { buildParcel } from '../../src/parcels/parcel';
import { buildPlanting } from '../../src/plantings/planting';
import { buildProduct } from '../../src/products/product';
import { applyEdit } from '../../src/records/edits';
import { buildHarvest } from '../../src/spray/harvest';
import { buildSpray } from '../../src/spray/spray';
import { buildAdjustment, buildReceipt } from '../../src/stock/stock';
import { buildObservation } from '../../src/worker/jobs';
import { serverDestination } from '../../src/stock/destination-words';
import type { Row } from '../../src/db/schema';
import { TEST_FARM_ID as F } from './factories';

// lp-30: the fields a record can carry when the farmer fills in EVERY optional box. phone-contract.test.ts only sees what its sample inputs set, so a field set only by an
// optional input (bbch, a late reason, a correction's history ...) would be missing from phone-columns.json. These rows are built by the app's real builders with every
// optional input set; phone-contract.test.ts merges their fields into the contract, and column-contract.test.ts checks that the committed file still holds them.
// Two writers are not builders: the harvest form adds `destination` (ui/HarvestForm.tsx, mirrored here with the same serverDestination) and the actor id the repo stamps.
const now = '2026-11-10T10:00:00.000Z';
const f = (text: string) => ({ notOnLabel: false, text });
const id = (n: number): string => `00000000-0000-4000-8000-${String(n + 5000).padStart(12, '0')}`;
const ok = <T extends { ok: boolean }>(r: T): Extract<T, { ok: true }> => { if (!r.ok) throw new Error(`full sample is not valid: ${JSON.stringify(r)}`); return r as Extract<T, { ok: true }>; };

export async function fullSamples(): Promise<Array<{ table: string; row: Row }>> {
  const box = { type: 'Polygon', coordinates: [[[23.35, 37.99], [23.351, 37.99], [23.351, 37.991], [23.35, 37.991], [23.35, 37.99]]] } as const;
  const parcel = ok(buildParcel({ name: 'P', area: '0,5', topo: 'plain', osde: 'A1', boundary: box, pin: { lat: 37.99, lng: 23.35, accuracy_m: 12 } }, F, now, id(1))).row;
  const crop = await cropRow(CATALOG[0], F, now);
  const planting = ok(buildPlanting({ parcelId: id(1), cropId: String(crop.id), variety: 'v', lot: 'l', area: '0,25', sownOn: '2026-11-10', status: 'growing', boundary: box }, F, now, id(2))).row;
  const product = ok(buildProduct({ name: 'Kocide', regNo: '1/2', type: 'fungicide', unit: 'kg', photoId: id(21) }, F, now, id(3))).row;
  const label = withSignOff(ok(buildLabelUse({ productId: id(3), cropId: String(crop.id), target: 't', source: 's', kind: 'range', unit: 'ml/str', doseMin: f('0,025'), doseMax: f('0,05'), phi: f('7'), rei: f('24'), maxApps: f('3') }, F, now, id(5))).row, 'Agronomist', '2026-11-01', now, { note: 'n', photoId: id(21) }) as Row;
  const next = ok(buildLabelUse({ productId: id(3), cropId: String(crop.id), target: 't', source: 's', kind: 'single', unit: 'ml/str', doseMin: f('0,03'), doseMax: f(''), phi: f('7'), rei: f('24'), maxApps: f('3') }, F, now, id(6))).row;
  const sup = supersede(label, next, 'new label', now)!;
  const rec = ok(buildReceipt({ productId: id(3), batch: 'B', expiry: '2028-03-31', qty: '4,5', photoId: id(21) }, F, now, { lot: id(7), movement: id(8) }));
  const adj = ok(buildAdjustment({ lotKey: id(7), productId: id(3), direction: 'out', qty: '1', reason: 'x', amendsId: id(8) }, F, now, id(9)));
  // sprayed more than LATE_AFTER_DAYS before it is recorded: a late reason is required, so it is written
  const spray = ok(buildSpray({ plantingIds: [id(2)], productId: id(3), applicatorId: id(10), sprayedAt: '2026-10-01T08:00:00Z', startedAt: '2026-10-01T07:30:00Z', dose: '0,025', doseUnit: 'ml/str', lotKey: id(7), qty: '0,25', water: '1', note: 'n',
    bbch: '65', prescription: 'RX-1', mixId: id(11), lateReason: 'forgot to write it down' },
    { label, plantings: [{ ...planting, crop_id: crop.id }], lot: rec.lot, lotBalance: '4.5', today: '2026-11-10' }, F, now, { job: id(12), spray: id(13), movement: id(14), plantingLinks: [id(15)] }));
  const harvest = ok(buildHarvest({ plantingId: id(2), crates: '12', harvestedAt: '2026-11-10T09:00:00Z', note: 'n', cutBy: id(10) }, [], [], F, now, id(16), [], [])).row;
  const edited = (row: Row, changes: Record<string, unknown>): Row => { const r = applyEdit(row, changes, 'typo', now); if (r.kind !== 'ok') throw new Error('full sample: the edit did not apply'); return r.row; };
  const obs = buildObservation(id(1), 'pest', 'aphids', { id: id(10), farm_id: F }, F, now, id(17), id(21)) as Row;   // a worker's observation with a photo
  return [
    { table: 'parcels', row: parcel }, { table: 'parcels', row: edited(parcel, { name: 'renamed' }) }, { table: 'plantings', row: planting }, { table: 'plantings', row: edited(planting, { variety: 'v2' }) }, { table: 'products', row: product },
    { table: 'label_uses', row: label }, { table: 'label_uses', row: sup.replacement }, { table: 'stock_lots', row: rec.lot }, { table: 'stock_movements', row: rec.movement }, { table: 'stock_movements', row: adj.movement },
    { table: 'jobs', row: spray.job }, { table: 'job_plantings', row: spray.jobPlantings[0] }, { table: 'job_spray', row: spray.spray }, { table: 'stock_movements', row: spray.movement! }, { table: 'observations', row: obs },
    { table: 'job_harvest', row: { ...harvest, actor_id: 'a', device_id: 'd', destination: serverDestination('dispatch') } },
  ];
}

/** The fields of those rows, per table. */
export async function fullSampleFields(): Promise<Record<string, string[]>> {
  const out: Record<string, Set<string>> = {};
  for (const { table, row } of await fullSamples()) for (const [k, v] of Object.entries(row)) if (v !== undefined) (out[table] ??= new Set()).add(k);
  return Object.fromEntries(Object.entries(out).map(([t, s]) => [t, [...s].sort()]));
}
