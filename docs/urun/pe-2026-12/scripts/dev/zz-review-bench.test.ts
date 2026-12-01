// REVIEW SCRATCH (not for commit): what one Σήμερα render computes, on the full Demo season, timed on this machine.
import 'fake-indexeddb/auto';
import { it } from 'vitest';
import raw from '../../../reference/prototype/data.json';
import { DEMO_FARM_ID } from '../../src/config';
import { applySeason } from '../../src/db/demo-season/load';
import { importDemo, type PrototypeData } from '../../src/db/import-demo';
import { newDb } from '../helpers/factories';
import { cutFromParcel } from '../../src/spray/harvest';
import { cutToday } from '../../src/summary/cutlist';
import { runningSince, waitRing, plantingWait } from '../../src/summary/wait';
import { reiToday } from '../../src/summary/rei';
import { doneRecords } from '../../src/summary/today';
import { jobHub } from '../../src/summary/jobs';
import { supplyByCrop } from '../../src/orders/available';
import { cutTodayBySlug } from '../../src/orders/tomorrow';
import { fillInSplit } from '../../src/export/fillin';
import type { Row } from '../../src/db/schema';

const TODAY = '2026-11-26'; const NOW = `${TODAY}T10:00:00Z`;

function render(r: Record<string, Row[]>) {
  const live = (xs: Row[]) => xs.filter((x) => !x.deleted_at);
  const { parcels, plantings, job_plantings: links, job_spray: sprays, label_uses: labels, job_harvest: harvests, jobs, crops, products, workers, stock_lots: lots } = r as Record<string, Row[]>;
  doneRecords(TODAY, sprays, harvests, jobs, links, plantings, () => '', () => '', {});
  for (const p of live(parcels)) live(plantings).filter((x) => x.parcel_id === p.id).forEach((x) => plantingWait(String(x.id), NOW, links, sprays, plantings, labels));   // urgentPlanting (worst case: called for the urgent parcel only)
  jobHub(jobs, TODAY);
  live(parcels).map((p) => cutFromParcel(p.id, NOW, plantings, links, sprays, labels));
  const ct = cutToday(live(parcels), live(plantings), links, sprays, () => '', NOW, labels);
  ct.lines.filter((l) => l.state === 'from').forEach((l) => { const s = runningSince(l.id, NOW, links, sprays, plantings, labels); if (s) waitRing(s, l.at, NOW); });
  reiToday(live(parcels), NOW, TODAY, plantings, links, sprays, labels);
  fillInSplit({ sprays, links, plantings, parcels, crops, products, workers, lots } as never);
  supplyByCrop(NOW, crops, plantings, links, sprays, harvests, labels);          // LoadsLine
  cutTodayBySlug(TODAY, harvests, plantings, crops);
}

it('bench', async () => {
  const db = await newDb(); await importDemo(db, raw as unknown as PrototypeData); await applySeason(db, TODAY);
  const names = ['parcels', 'plantings', 'job_plantings', 'job_spray', 'label_uses', 'job_harvest', 'jobs', 'crops', 'products', 'workers', 'stock_lots'] as const;
  const r: Record<string, Row[]> = {};
  for (const n of names) r[n] = await db[n].where('farm_id').equals(DEMO_FARM_ID).toArray();
  console.log('rows', Object.fromEntries(names.map((n) => [n, r[n]!.length])));
  for (let i = 0; i < 3; i++) render(r);
  const N = 20; let t = performance.now(); for (let i = 0; i < N; i++) render(r); const one = (performance.now() - t) / N;
  // a year of records: the sprays, links and harvests ×6 (new ids), same parcels/plantings/labels
  const big: Record<string, Row[]> = { ...r };
  for (const k of ['job_spray', 'job_plantings', 'job_harvest', 'jobs'] as const) big[k] = Array.from({ length: 6 }, (_, i) => r[k]!.map((x) => ({ ...x, id: `${String(x.id)}~${i}`, ...(k === 'job_plantings' || k === 'job_spray' ? { job_id: `${String(x.job_id)}~${i}` } : {}), ...(k === 'jobs' ? {} : {}) }))).flat();
  big.jobs = Array.from({ length: 6 }, (_, i) => r.jobs!.map((x) => ({ ...x, id: `${String(x.id)}~${i}` }))).flat();
  for (let i = 0; i < 2; i++) render(big);
  t = performance.now(); for (let i = 0; i < 5; i++) render(big); const six = (performance.now() - t) / 5;
  const parts: Record<string, () => unknown> = {
    cutFromParcel: () => big.parcels!.map((p) => cutFromParcel(p.id, NOW, big.plantings!, big.job_plantings!, big.job_spray!, big.label_uses!)),
    cutToday: () => cutToday(big.parcels!, big.plantings!, big.job_plantings!, big.job_spray!, () => '', NOW, big.label_uses!),
    reiToday: () => reiToday(big.parcels!, NOW, TODAY, big.plantings!, big.job_plantings!, big.job_spray!, big.label_uses!),
    fillInSplit: () => fillInSplit({ sprays: big.job_spray, links: big.job_plantings, plantings: big.plantings, parcels: big.parcels, crops: big.crops, products: big.products, workers: big.workers, lots: big.stock_lots } as never),
    supplyByCrop: () => supplyByCrop(NOW, big.crops!, big.plantings!, big.job_plantings!, big.job_spray!, big.job_harvest!, big.label_uses!),
    doneRecords: () => doneRecords(TODAY, big.job_spray!, big.job_harvest!, big.jobs!, big.job_plantings!, big.plantings!, () => '', () => '', {}),
  };
  for (const [k, f] of Object.entries(parts)) { const t0 = performance.now(); for (let i = 0; i < 5; i++) f(); console.log(k, ((performance.now() - t0) / 5).toFixed(1), 'ms'); }
  console.log(`one Σήμερα compute: season ${one.toFixed(1)} ms; ×6 records ${six.toFixed(1)} ms (this machine, Node)`);
}, 120_000);
