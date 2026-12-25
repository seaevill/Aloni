import { parseDecimal, parseWhole } from '@aloni/rules-core';
import type { AppDB } from '../db/schema';
import { delLocal, put, putLocal } from '../repo';
import { workRow } from './server-rows';
import { InvalidInput } from '../records/invalid';
import { serverFieldOn } from '../owner-records/mode';
import type { Day } from '../weather/strip';

// «Λίπανση» and «Άρδευση» RECORDS: what was done on a parcel, typed by the owner (a day, the form of the nitrogen as the package says, the kg of N per στρέμμα, the minutes / m³ of water).
// The app suggests no fertiliser, no quantity and no schedule; it only keeps the record. Kept on this phone per farm: the server tables `job_fertilise` / `job_irrigate` exist but do not sync yet
// (a SQL file, separate). The weather of that day is copied from the stored weather when it is known.
export interface Snapshot { tmin?: number; tmax?: number; rain?: number; wind?: number; gust?: number }
export interface Work {
  id: string; parcel_id: string; kind: 'fertilise' | 'irrigate'; day: string;
  n_form?: string; n_kg_per_str?: string; minutes?: string; m3?: string; weather?: Snapshot;
}
export type WorkInput = Omit<Work, 'id' | 'weather'>;
const key = (farm: string): string => `field_work:${farm}`;
const DAY = /^\d{4}-\d{2}-\d{2}$/;

const localWork = async (db: AppDB, farm: string): Promise<Work[]> => ((await db.settings.get(key(farm)))?.value as Work[] | undefined) ?? [];
const ownRow = (w: Work, farm: string, now: string) => workRow({ parcel_id: w.parcel_id, kind: w.kind, day: w.day, n_form: w.n_form, n_kg_per_str: w.n_kg_per_str, minutes: w.minutes, m3: w.m3 }, farm, w.id, now, w.weather);
/** SQL 0042 (owner only): once the owner confirmed it the records are server rows; those typed on this phone before move up ONCE (same id), then the phone copy is removed. A local record the server would refuse stays on the phone. */
const running = new Map<string, Promise<Work[]>>();
/** Two screens asking at the same moment share ONE run: the one-time move up must never run twice (a record would exist on the phone AND on the server). */
export function loadWork(db: AppDB, farm: string): Promise<Work[]> {
  const k = `${db.name}:${farm}`; const going = running.get(k);
  if (going) return going;
  const p = loadWorkOnce(db, farm).finally(() => running.delete(k));
  running.set(k, p);
  return p;
}
async function loadWorkOnce(db: AppDB, farm: string): Promise<Work[]> {
  if (!(await serverFieldOn(db, farm))) return localWork(db, farm);
  const old = await localWork(db, farm); const kept: Work[] = [];
  for (const w of old) { try { await put(db, 'field_work', ownRow(w, farm, new Date().toISOString()), 'insert'); } catch { kept.push(w); } }
  if (old.length > 0) { if (kept.length === 0) await delLocal(db, key(farm)); else await putLocal(db, key(farm), kept); }
  const at = (r: Record<string, unknown>): number => Date.parse(String(r.created_at));
  const rows = (await db.field_work.where('farm_id').equals(farm).toArray()).filter((r) => !r.deleted_at).sort((a, b) => at(a) - at(b)).map((r): Work => ({
    id: String(r.id), parcel_id: String(r.parcel_id), kind: r.kind as Work['kind'], day: String(r.day),
    ...(typeof r.n_form === 'string' ? { n_form: r.n_form } : {}), ...(typeof r.n_kg_per_str === 'string' ? { n_kg_per_str: r.n_kg_per_str } : {}),
    ...(typeof r.minutes_str === 'string' ? { minutes: r.minutes_str } : {}), ...(typeof r.m3_str === 'string' ? { m3: r.m3_str } : {}),
    ...(typeof r.weather === 'object' && r.weather !== null ? { weather: r.weather as Snapshot } : {}),
  }));
  return [...kept, ...rows];                  // entry order: a kept phone record is older than the server rows
}
export async function addWork(db: AppDB, farm: string, input: WorkInput, id: string, today: string, weather?: Snapshot): Promise<Work> {
  if (input.parcel_id === '') throw new InvalidInput('no parcel');
  if (!DAY.test(input.day) || !Number.isFinite(Date.parse(`${input.day}T12:00:00Z`)) || input.day > today) throw new InvalidInput('bad day');
  const rec: Work = { id, parcel_id: input.parcel_id, kind: input.kind, day: input.day };
  if (input.kind === 'fertilise') {
    const form = (input.n_form ?? '').trim();
    if (form === '') throw new InvalidInput('N form is mandatory');
    rec.n_form = form;
    const kg = (input.n_kg_per_str ?? '').trim();
    if (kg !== '') { if (!parseDecimal(kg).known) throw new InvalidInput('bad quantity'); rec.n_kg_per_str = kg; }
  } else {
    const minutes = (input.minutes ?? '').trim(); const m3 = (input.m3 ?? '').trim();
    if (minutes === '' && m3 === '') throw new InvalidInput('minutes or m3');
    if (minutes !== '') { if (!parseWhole<'Minutes'>(minutes).known) throw new InvalidInput('bad minutes'); rec.minutes = minutes; }
    if (m3 !== '') { if (!parseDecimal(m3).known) throw new InvalidInput('bad m3'); rec.m3 = m3; }
  }
  if (weather !== undefined) rec.weather = weather;
  if (await serverFieldOn(db, farm)) { await put(db, 'field_work', ownRow(rec, farm, new Date().toISOString()), 'insert'); return rec; }
  await putLocal(db, key(farm), [...(await localWork(db, farm)), rec]);
  return rec;
}
export async function removeWork(db: AppDB, farm: string, id: string): Promise<void> {
  if (await serverFieldOn(db, farm)) {          // never edited or deleted on the server: tombstoned, once
    const row = await db.field_work.get(id);
    if (row && !row.deleted_at) { const now = new Date().toISOString(); await put(db, 'field_work', { ...row, deleted_at: now, updated_at: now }, 'update'); return; }
    if (!row) await putLocal(db, key(farm), (await localWork(db, farm)).filter((w) => w.id !== id));   // a kept local record
    return;
  }
  await putLocal(db, key(farm), (await localWork(db, farm)).filter((w) => w.id !== id));
}
/** Undo of `removeWork` (hata-186). A server tombstone is never lifted: the same facts go up as ONE new row with the given id, so a repeated undo adds nothing. A phone record simply returns. */
export async function restoreWork(db: AppDB, farm: string, w: Work, newId: string): Promise<void> {
  if (await serverFieldOn(db, farm)) {
    const row = await db.field_work.get(w.id);
    if (row) {
      if (row.deleted_at && !(await db.field_work.get(newId))) await put(db, 'field_work', ownRow({ ...w, id: newId }, farm, new Date().toISOString()), 'insert');
      return;
    }
  }
  const list = await localWork(db, farm);
  if (!list.some((x) => x.id === w.id)) await putLocal(db, key(farm), [...list, w]);
}
/** The known values of the stored weather of that day; nothing when the day has none (nothing is invented). */
export function snapshotOf(days: readonly Day[], day: string): Snapshot | undefined {
  const d = days.find((x) => x.date === day);
  if (!d) return undefined;
  const s: Snapshot = {};
  if (d.tmin !== undefined) s.tmin = d.tmin;
  if (d.tmax !== undefined) s.tmax = d.tmax;
  if (d.rain !== undefined) s.rain = d.rain;
  if (d.wind !== undefined) s.wind = d.wind;
  if (d.gust !== undefined) s.gust = d.gust;
  return Object.keys(s).length === 0 ? undefined : s;
}
