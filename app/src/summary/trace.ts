import { dateAfterDays, known, parseInstant, parsePhiDays, parseWhole, phiEnd, waitOver } from '@aloni/rules-core';
import type { Row } from '../db/schema';
import { NOT_ON_LABEL } from '../labels/label-use';
import { labelEnds } from '../spray/harvest';
import { effectiveSprays } from '../spray/spray';
import type { DestinationRecord } from '../stock/destination';
import { crateLabel, dayOf } from './crate-label';

// ar-4a «Ιχνηλασιμότητα»: lot code (the 8 characters on the crate sticker) -> harvest, planting, field (ΟΣΔΕ, ΚΑΕΚ), sowing day, the sprays of the last 90 days on that planting, where the crates went.
// A pure report of what is RECORDED. It never decides, never says «safe» and never shortens a waiting period: the PHI status of a spray at the cut comes ONLY from the signed label use (the same
// labelEnds the harvest gate uses; a stored period may only extend it). No signed label = «unknown». Every table is cut to ONE farm first, so a Demo row can never enter a real trace (or the reverse),
// even when it points at the other farm's ids.
export const TRACE_DAYS = 90;
export type SprayPhi = { state: 'unknown' } | { state: 'over' | 'running'; endsAt: string };
export interface TraceSpray { id: string; at: string; day: string; productId: string | undefined; product: string | undefined; regNo: string | undefined; phi: SprayPhi }
/** `day` = the Athens day the crates left the field (direct) or went into the store. When they left the store is not recorded per lot. The receiver's phone is never carried. */
export interface TraceDestination { kind: 'direct' | 'store' | 'unknown'; receiver?: string; day: string }
export type Trace =
  | { found: false; reason: 'unknown' | 'ambiguous' }
  | {
    found: true; lot: string;
    harvest: { id: string; at: string; day: string; crates: number | undefined };
    planting: { id: string; cropId: string | undefined; sownOn: string | undefined };
    parcel: { id: string; name: string | undefined; osde: string | undefined; kaek: string | undefined } | undefined;
    sprays: TraceSpray[]; destination: TraceDestination;
  };
export interface TraceData {
  farmId: string; harvests: readonly Row[]; plantings: readonly Row[]; parcels: readonly Row[]; links: readonly Row[]; jobs: readonly Row[]; sprays: readonly Row[]; labels: readonly Row[]; products: readonly Row[];
  destinations: Readonly<Record<string, DestinationRecord>>; /** ΚΑΕΚ typed on this phone (parcel id -> 12 digits); the parcel row's own `kaek` wins */ kaek?: Readonly<Record<string, string>>;
}

const str = (v: unknown): string | undefined => (typeof v === 'string' && v.trim() !== '' ? v : undefined);
const whole = (iso: string): string => iso.replace(/\.\d+Z$/, 'Z');
const later = (a: string, b: string): string => (a > b ? a : b);

function phiAtCut(sp: Row, planting: Row | undefined, labels: readonly Row[], cutAt: string): SprayPhi {
  const lab = labelEnds(sp, planting, labels);
  const days = typeof sp.phi_days === 'string' && sp.phi_days !== NOT_ON_LABEL ? parsePhiDays(sp.phi_days) : parsePhiDays('');
  const stored = phiEnd(String(sp.sprayed_at), days);
  if (!lab || !stored.known || !parseInstant(cutAt).known) return { state: 'unknown' };
  const endsAt = later(stored.value, lab.phi);
  return { state: waitOver(cutAt, known(endsAt)) ? 'over' : 'running', endsAt };
}

export function traceLot(code: string, d: TraceData): Trace {
  const want = code.trim().toUpperCase();
  const own = (rows: readonly Row[]): Row[] => rows.filter((r) => r.farm_id === d.farmId);
  const hits = want === '' ? [] : own(d.harvests).filter((h) => !h.deleted_at && crateLabel(h, '').lot === want);
  const h = hits[0];
  if (!h || hits.length === 0) return { found: false, reason: 'unknown' };
  if (hits.length > 1) return { found: false, reason: 'ambiguous' };
  const at = typeof h.harvested_at === 'string' ? h.harvested_at : '';
  const day = dayOf(at);
  const planting = own(d.plantings).find((p) => p.id === h.planting_id);
  const parcelRow = planting ? own(d.parcels).find((p) => p.id === planting.parcel_id) : undefined;
  const n = parseWhole<'Crates'>(typeof h.crates_str === 'string' ? h.crates_str : '');
  const rowKaek = typeof parcelRow?.kaek === 'string' && /^\d{12}$/.test(parcelRow.kaek) ? parcelRow.kaek : undefined;

  // sprays: this farm's links -> jobs; amendments resolved inside this farm; cancelled/deleted jobs and deleted rows dropped; Athens days [harvest day - 90, harvest day], never after the cut
  const from = day === '' ? undefined : dateAfterDays(day, -TRACE_DAYS);
  const jobs = new Set(own(d.links).filter((l) => l.planting_id === h.planting_id).map((l) => String(l.job_id)));
  const dead = new Set(own(d.jobs).filter((j) => j.deleted_at || j.status === 'cancelled').map((j) => j.id));
  const sprays = from?.known === true && parseInstant(at).known
    ? effectiveSprays(own(d.sprays)).filter((s) => !s.deleted_at && jobs.has(String(s.job_id)) && !dead.has(String(s.job_id))).filter((s) => {
      const sd = dayOf(typeof s.sprayed_at === 'string' ? s.sprayed_at : '');
      return sd !== '' && sd >= from.value && sd <= day && Date.parse(String(s.sprayed_at)) <= Date.parse(at);
    }).sort((a, b) => { const x = `${String(a.sprayed_at)}|${String(a.id)}`; const y = `${String(b.sprayed_at)}|${String(b.id)}`; return x < y ? -1 : x > y ? 1 : 0; })
    : [];
  const dest = d.destinations[String(h.id)];
  return {
    found: true, lot: want,
    harvest: { id: String(h.id), at, day, crates: n.known ? n.value : undefined },
    planting: { id: String(h.planting_id), cropId: str(planting?.crop_id), sownOn: str(planting?.sown_on) },
    parcel: parcelRow ? { id: String(parcelRow.id), name: str(parcelRow.name), osde: str(parcelRow.opekepe_code), kaek: rowKaek ?? d.kaek?.[String(parcelRow.id)] } : undefined,
    sprays: sprays.map((s) => {
      const product = own(d.products).find((p) => p.id === s.product_id);
      return { id: String(s.id), at: String(s.sprayed_at), day: dayOf(String(s.sprayed_at)), productId: str(s.product_id), product: str(product?.name), regNo: str(product?.reg_no), phi: phiAtCut(s, planting, own(d.labels), whole(at)) };
    }),
    destination: dest?.d === 'dispatch' ? { kind: 'direct', ...(str(dest.name) ? { receiver: str(dest.name) } : {}), day } : dest?.d === 'store' ? { kind: 'store', day } : { kind: 'unknown', day },
  };
}
