import { useState } from 'preact/hooks';
import { SheetActions } from './ds';
import { activeFarm, dataVersion, db } from '../db';
import { addDecimal, known, mulDecimal, type Decimal } from '@aloni/rules-core';
import { formatDate, t, type I18nKey } from '../i18n';
import { bindFormulation, formatDose, formatQty } from '../i18n/format';
import { DOSE_UNITS, readUse, statusOf } from '../labels/label-use';
import { writeSpray } from './sprayWrite';
import { balanceOf, effectiveLots } from '../stock/stock';
import { athensToday } from '../plantings/planting';
import { exceedsMax, priorApps } from '../spray/apps';
import { orderProducts } from '../spray/productOrder';
import { doseOutsideLabel } from '../spray/spray';
import { parseDecimal } from '@aloni/rules-core';
import { buildSpray, isLate, type Flag, type SprayInput } from '../spray/spray';
import { athensInstant, athensLocalNow, instantOf } from '../spray/time';
import { useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';
import { StartChips } from './StartChips';
import type { Row } from '../db/schema';
import { Lines, badgeText } from './LabelUses';
import { UNIT_KEYS } from './LabelUseForm';
import { BackBar } from './BackBar';
import { nameOf } from './screens';
import { anyFailed, useRows } from './useRows';
import { missingKeys, missingMessage } from './missing';
import './spray-v2.css';

export const FLAG_KEYS: Record<Flag, I18nKey> = {
  label_none: 'spray.flag.label_none', label_blocked: 'spray.flag.label_blocked', label_unsigned: 'spray.flag.label_unsigned', label_changed: 'spray.flag.label_changed',
  dose_outside_label: 'spray.flag.dose_outside_label', dose_unit_differs: 'spray.flag.dose_unit_differs', lot_expired: 'spray.flag.lot_expired', stock_negative: 'spray.flag.stock_negative', max_apps_exceeded: 'spray.flag.max_apps_exceeded', quantity_unknown: 'spray.flag.quantity_unknown', late_entry: 'spray.flag.late_entry',
};
const RED: readonly Flag[] = ['label_none', 'label_blocked'];
const text = (v: unknown): string => (typeof v === 'string' ? v : '');
/** «YYYY-MM-DDTHH:mm» in the phone's own clock, for the date-time box. */

/** rk-4: a finished choice shown as ONE line (the value, a chevron drawn by the stylesheet); a tap opens or folds the choice again. The heading above it stays. */
function FoldRow({ testId, open, labelledBy, onToggle, children }: { testId: string; open: boolean; labelledBy: string; onToggle: () => void; children: string }) {
  return <button type="button" class="spray-sum" aria-expanded={open} aria-labelledby={`${labelledBy} ${testId}-v`} data-testid={testId} onClick={onToggle}><span id={`${testId}-v`}>{children}</span></button>;
}

/**
 * Record a spray that happened. It is never refused because of the label: weak labels, a dose outside the range, an expired lot or negative stock are
 * shown as marks and saved on the record. The waiting period comes only from a signed label; otherwise it is unknown and the harvest stays blocked.
 */
export function SprayForm({ onDone }: { onDone: (saved: boolean) => void }) {
  const { busy, failed: saveFailed, submit } = useSubmit(true);
  const [openedFor] = useState(() => activeFarm.value);   // hata-115: the farm this form was opened for; a record is never written to another one
  const plantings = useRows('plantings'); const crops = useRows('crops'); const parcels = useRows('parcels'); const products = useRows('products');
  const labels = useRows('label_uses'); const sprays = useRows('job_spray'); const links = useRows('job_plantings'); const lots = useRows('stock_lots'); const moves = useRows('stock_movements'); const workers = useRows('workers');
  const live = (q: { rows: Row[] | null }) => q.rows?.filter((r) => !r.deleted_at) ?? [];
  const [sel, setSel] = useState<string[]>([]);
  const [productId, setProductId] = useState('');
  const [workerId, setWorkerId] = useState('');
  const [when, setWhen] = useState(athensLocalNow(new Date()) ?? '');
  const [mixDraft] = useState(() => crypto.randomUUID()); const [inMix, setInMix] = useState(0);   // tank mix: the records saved so far with «+ another product»
  const [startWhen, setStartWhen] = useState(''); const [bbch, setBbch] = useState(''); const [prescription, setPrescription] = useState('');   // the start is REQUIRED and never pre-filled (a guess is not a record)
  const [dose, setDose] = useState('');
  const [unit, setUnit] = useState<(typeof DOSE_UNITS)[number] | undefined>(undefined);
  const [lotKey, setLotKey] = useState<string | undefined>(undefined);
  const [qty, setQty] = useState(''); const [qtyUnknown, setQtyUnknown] = useState(false);
  const [water, setWater] = useState('');
  const [note, setNote] = useState('');
  const [lateReason, setLateReason] = useState(''); const [overReason, setOverReason] = useState(''); const [doseReason, setDoseReason] = useState('');
  const [failed, setFailed] = useState(false);
  const [reopen, setReopen] = useState({ product: false, worker: false });   // rk-4: a finished choice folds into one summary line; a tap on the line opens it again

  const chosen = live(plantings).filter((p) => sel.includes(p.id));
  const label = productId && chosen.length ? live(labels).find((l) => l.product_id === productId && l.crop_id === chosen[0].crop_id) : undefined;
  const product = live(products).find((p) => p.id === productId);
  const worker = live(workers).find((w) => w.id === workerId);
  const myLots = effectiveLots(lots.rows?.filter((l) => l.product_id === productId) ?? []);
  const lot = myLots.find((l) => l.lot_key === lotKey);
  const balance = lot ? balanceOf((moves.rows ?? []).filter((m) => m.lot_key === lotKey)) : undefined;
  const sprayedAt = athensInstant(when) ?? '';
  const input: SprayInput = { plantingIds: sel, productId, applicatorId: workerId, sprayedAt, startedAt: athensInstant(startWhen), bbch, prescription, mixId: inMix > 0 ? mixDraft : undefined, dose, doseUnit: unit, lotKey, ...(lots.failed ? { lotUnreadable: true } : {}), qty, qtyUnknown, water, note, lateReason, overReason, doseReason };
  const prior = anyFailed(sprays, links) ? 'unknown' as const : priorApps(sprays.rows ?? [], links.rows ?? [], sel, productId);   // hata-131: a table the phone could not read is not «no earlier sprays»: unknown counts as past the signed maximum (reason asked), never 0
  const typedDose = parseDecimal(dose);
  const outside = typedDose.known && unit !== undefined && doseOutsideLabel(label, typedDose.value, unit); // the reason field appears only for a dose outside the label
  const over = exceedsMax(label, prior); // the reason field appears only when this spraying passes the signed label's maximum
  const late = sprayedAt !== '' && isLate(sprayedAt, new Date().toISOString()); // the reason field appears only for a late entry
  const ids = { job: crypto.randomUUID(), spray: crypto.randomUUID(), movement: crypto.randomUUID(), plantingLinks: sel.map(() => crypto.randomUUID()) };
  const sprayCtx = { priorApps: prior, label, plantings: chosen, lot, lotBalance: balance, today: athensToday(new Date()) ?? '' };
  const r = buildSpray(input, sprayCtx, openedFor, new Date().toISOString(), ids);
  const rMix = buildSpray({ ...input, mixId: mixDraft }, sprayCtx, openedFor, new Date().toISOString(), ids);   // the same record as the FIRST product of a tank mix
  const pickLabelDefaults = (_l: Row | undefined) => undefined;   // NOTHING is filled in for the owner: the label's dose is shown beside the field and a tap on «Ίδια με την ετικέτα» copies it (T6)
  const lu = label ? readUse(label) : undefined;
  const labelDose = lu && lu.dose.known ? { min: formatDose(known(lu.dose.value.min)), max: formatDose(known(lu.dose.value.max)), single: lu.dose.value.kind === 'single', unit: lu.dose.value.unit } : undefined;
  const perStr = unit !== undefined && /^(ml|g|l|kg)\/str$/.test(unit) ? unit.split('/')[0] : undefined;
  const areasKnown = chosen.every((p) => parseDecimal(String(p.area_str ?? '')).known);      // a total for only part of the area would mislead: no hint then
  const area = !areasKnown ? undefined : chosen.reduce<Decimal | undefined>((sum, p) => { const a = parseDecimal(String(p.area_str ?? '')); return a.known ? (sum === undefined ? a.value : (addDecimal(sum, a.value) as Decimal)) : sum; }, undefined);
  const totalHint = perStr && typedDose.known && area !== undefined ? { area: String(area), dose: String(typedDose.value), u: perStr, total: mulDecimal(area, typedDose.value) } : undefined;   // text only, exact decimals: never written into a field
  // ev-40: the lot is NEVER chosen for the person, not even when only one is left: a stock movement on a lot nobody picked would take the quantity from the wrong batch. The lot stays optional, as before.
  const focusFirstError = () => { requestAnimationFrame(() => { const el = document.querySelector<HTMLElement>('.msg.error[role="alert"]'); const typing = document.activeElement instanceof HTMLElement && document.activeElement.matches('input, textarea, select'); /* q-2e: a frame that lands late must not pull focus (and the first typed characters) away from a field the person has already tapped */ if (el && !typing) { el.scrollIntoView({ block: 'center' }); el.focus(); } }); };
  const save = async (more: boolean) => {
    const rec = more ? rMix : r;
    if (!rec.ok) { setFailed(true); focusFirstError(); return; }
    if (!(await writeSpray(db, rec, openedFor, activeFarm.value))) { onDone(false); return; }      // the farm changed under the open form: nothing is written, the form closes
    dataVersion.value++;
    if (!more) { onDone(true); return; }
    // tank mix: the plantings, the times and the applicator stay; the next product starts empty (its own label, dose, lot and waiting periods)
    setInMix(inMix + 1); setProductId(''); setDose(''); setUnit(undefined); setLotKey(undefined); setQty(''); setQtyUnknown(false); setWater(''); setNote(''); setPrescription(''); setFailed(false);
  };
  const [moreOpen, setMoreOpen] = useState(false);
  const hasOptional = [water, note, bbch, prescription].some((v) => v.trim() !== '') || (failed && !r.ok && Boolean(r.errors.bbch || r.errors.water));    // never hidden while it holds something or has an error
  // dv-31: plantings are grouped under their field (as in the harvest form); under a heading a tile is the crop only, twins in one field add the sowing date. The full «crop · field» stays the accessible name.
  const cropName = (p: Row): string => nameOf(crops.rows?.find((c) => c.id === p.crop_id) ?? {}) || t('value.unknown');
  const parcelName = (pid: string): string => text(parcels.rows?.find((x) => x.id === pid)?.name) || t('value.unknown');
  const fieldIds = [...new Set(live(plantings).map((p) => text(p.parcel_id)))];
  const twinDate = (p: Row): string => (live(plantings).filter((q) => q.parcel_id === p.parcel_id && q.crop_id === p.crop_id).length > 1 && p.sown_on ? formatDate(text(p.sown_on)) : '');
  const tileText = (p: Row): string => [cropName(p), twinDate(p)].filter(Boolean).join(' · ');
  // the accessible name STARTS with the visible tile text («crop · date»), then the field (WCAG 2.5.3 label-in-name): «Ρόκα · Τρί 17 Νοε · Μεσαίο Χωράφι»
  const plantingLabel = (p: Row): string => t('spray.planting', { crop: tileText(p), parcel: String(parcels.rows?.find((x) => x.id === p.parcel_id)?.name ?? '') });
  const otherCrop = (p: Row): boolean => chosen.length > 0 && !sel.includes(p.id) && p.crop_id !== chosen[0]?.crop_id;   // rk-4: once a crop is chosen the other crops cannot be picked (one crop per record, as before): their tiles are out of the way, not removed
  const toggle = (id: string) => setSel(sel.includes(id) ? sel.filter((x) => x !== id) : [...sel, id]);
  const unitText = text(product?.unit);
  const lotQtyCopy = lotKey && totalHint && ((perStr === 'l' && unitText === 'L') || (perStr === 'kg' && unitText === 'kg')) ? formatQty(totalHint.total) : undefined;
  const needs = live(plantings).length === 0 || live(products).length === 0 || live(workers).length === 0;

  const ordered = orderProducts(live(products), live(labels), chosen[0]?.crop_id);   // ev-40: signed label for the chosen crop first, fertilisers apart; an order only, nothing leaves the list
  const productTile = (p: Row) => <button key={p.id} aria-pressed={productId === p.id} onClick={() => { setReopen({ ...reopen, product: false }); setProductId(p.id); setLotKey(undefined); setQty(''); setQtyUnknown(false); pickLabelDefaults(chosen.length ? live(labels).find((l) => l.product_id === p.id && l.crop_id === chosen[0].crop_id) : undefined); }}>{bindFormulation(nameOf(p))}</button>;

  const missing = r.ok ? [] : missingKeys({ ...r.errors, dose: r.errors.dose && dose.trim() === '' }, ['plantings', 'product', 'applicator', 'time', 'dose', 'doseUnit'] as const);
  return (
    <section class="detail spray-v2">
      <BackBar onBack={() => onDone(false)} testId="spray-back" form />
      <h1 tabIndex={-1}>{t('spray.add')}</h1>
      {inMix > 0 && <p class="msg" role="status" data-testid="spray-mix-note">{t('spray.mix.note', { n: inMix })}</p>}
      {needs && <p class="msg error" role="alert" tabIndex={-1} data-testid="spray-needs">{t('spray.needs')}</p>}
      <h2 class="step" id="spray-plantings-h" data-done={sel.length > 0 ? 'yes' : 'no'}>{t('spray.plantings')}</h2>
      <div class="spray-choices spray-fields" role="group" aria-label={t('spray.plantings')} data-testid="spray-plantings">{fieldIds.map((pid) => (
        <div key={pid} class="spray-field" hidden={chosen.length > 0 && live(plantings).filter((p) => text(p.parcel_id) === pid).every(otherCrop)}>
          <h3>{parcelName(pid)}</h3>
          <div class="seg two">{live(plantings).filter((p) => text(p.parcel_id) === pid).map((p) => <button key={p.id} class={twinDate(p) ? 'dated' : undefined} aria-label={plantingLabel(p)} aria-pressed={sel.includes(p.id)} data-testid="spray-planting" hidden={otherCrop(p)} disabled={otherCrop(p)} onClick={() => toggle(p.id)}>{tileText(p)}</button>)}</div>
        </div>
      ))}</div>
      {chosen.length > 0 && <p class="muted" data-testid="spray-onecrop">{t('spray.oneCrop')}</p>}
      <h2 class="step" id="spray-product-h" data-done={productId !== '' ? 'yes' : 'no'}>{t('spray.product')}</h2>
      {product && <FoldRow testId="spray-sum-product" open={reopen.product} labelledBy="spray-product-h" onToggle={() => setReopen({ ...reopen, product: !reopen.product })}>{bindFormulation(nameOf(product))}</FoldRow>}
      {(!product || reopen.product) && <div class="spray-choices spray-products" role="group" aria-label={t('spray.product')}>
        <div class="seg two">{ordered.main.map(productTile)}</div>
        {ordered.fertilisers.length > 0 && <><h3 data-testid="spray-products-fert">{t('product.type.fertiliser')}</h3><div class="seg two">{ordered.fertilisers.map(productTile)}</div></>}
      </div>}
      {product && !text(product.reg_no) && <p class="badge warn bi" role="note" data-testid="spray-noreg">{t('product.noreg')}</p>}
      {productId && chosen.length > 0 && (
        <div class="card" data-testid="spray-label"><strong>{t('spray.label.title')}</strong>
          {label ? <><span class={`badge ${statusOf(label)}`}>{badgeText(label, statusOf(label))}</span><Lines row={label} /></> : <span class="badge blocked">{t('spray.flag.label_none')}</span>}
        </div>
      )}
      <h2 class="step" id="spray-dose-h" data-done={unit !== undefined && dose.trim() !== '' ? 'yes' : 'no'}>{t('spray.dose')}</h2>
      {labelDose && (
        <p class="muted" data-testid="spray-label-dose">{labelDose.single ? t('spray.label.dose', { v: labelDose.min, unit: t(UNIT_KEYS[labelDose.unit]) }) : t('spray.label.range', { a: labelDose.min, b: labelDose.max, unit: t(UNIT_KEYS[labelDose.unit]) })}</p>
      )}
      {labelDose?.single && label && statusOf(label) === 'signed' && <button class="btn secondary" data-testid="spray-dose-same" onClick={() => { setDose(labelDose.min); setUnit(labelDose.unit); }}>{t('spray.label.same')}</button>}
      <span class="inbox dose-box"><input class="input" value={dose} inputMode="decimal" autoComplete="off" aria-labelledby="spray-dose-h" aria-describedby="spray-unit-shown" data-testid="spray-dose" onInput={(e) => setDose((e.target as HTMLInputElement).value)} /><span class="unit" id="spray-unit-shown" data-testid="spray-unit-shown">{unit !== undefined ? t(UNIT_KEYS[unit]) : ''}</span></span>
      <div class="seg two spray-choices" role="group" data-testid="spray-units" aria-label={t('spray.unit')}>{DOSE_UNITS.map((u) => <button key={u} aria-pressed={unit === u} onClick={() => setUnit(u)}>{t(UNIT_KEYS[u])}</button>)}</div>
      {totalHint && <p class="muted" id="spray-total-hint" data-testid="spray-total-hint">{t('spray.hint.total', { area: formatQty(totalHint.area), dose: formatQty(totalHint.dose), u: totalHint.u, total: formatQty(totalHint.total) })}</p>}
      {outside && (
        <label class="field">{t('spray.dose.reason')}
          <input class="input" value={doseReason} autoComplete="off" data-testid="spray-dose-reason" onInput={(e) => setDoseReason((e.target as HTMLInputElement).value)} />
        </label>
      )}
      <h2 class="step" id="spray-worker-h" data-done={workerId !== '' ? 'yes' : 'no'}>{t('spray.worker')}</h2>
      {worker && <FoldRow testId="spray-sum-worker" open={reopen.worker} labelledBy="spray-worker-h" onToggle={() => setReopen({ ...reopen, worker: !reopen.worker })}>{String(worker.name)}</FoldRow>}
      {(!worker || reopen.worker) && <div class="seg two spray-choices" role="group" aria-label={t('spray.worker')}>{live(workers).map((w) => <button key={w.id} aria-pressed={workerId === w.id} onClick={() => { setReopen({ ...reopen, worker: false }); setWorkerId(w.id); }}>{String(w.name)}</button>)}</div>}
      <label class="field">{t('spray.start')}
        <input class="input" type="datetime-local" value={startWhen} data-testid="spray-start" onInput={(e) => setStartWhen((e.target as HTMLInputElement).value)} />
      </label>
      <StartChips end={when} value={startWhen} labelKey="spray.start" onPick={setStartWhen} />
      {failed && !r.ok && r.errors.start && <p class="msg error" role="alert" tabIndex={-1} data-testid="spray-start-error">{t('spray.start.error')}</p>}
      <label class="field">{t('spray.time')}
        <input class="input" type="datetime-local" value={when} data-testid="spray-time" onInput={(e) => setWhen((e.target as HTMLInputElement).value)} />
      </label>
      {late && (
        <label class="field">{t('spray.late.reason')}
          <input class="input" value={lateReason} autoComplete="off" data-testid="spray-late-reason" onInput={(e) => setLateReason((e.target as HTMLInputElement).value)} />
        </label>
      )}
      {over && (
        <label class="field">{t('spray.over.reason')}
          <input class="input" value={overReason} autoComplete="off" data-testid="spray-over-reason" onInput={(e) => setOverReason((e.target as HTMLInputElement).value)} />
        </label>
      )}
      {productId && (myLots.length > 0 || lots.failed) && (
        <>
          <h2>{t('spray.lot')}</h2>
          {lots.failed && <p class="muted" data-testid="spray-lot-unknown">{t('value.unknown')}</p>}   {/* hata-134: lots the phone could not read are not «no lots»; the record is still allowed (the lot is optional) */}
          <div class="seg two">{myLots.map((l) => <button key={l.id} aria-pressed={lotKey === l.lot_key} onClick={() => setLotKey(lotKey === l.lot_key ? undefined : String(l.lot_key))}>{text(l.batch) || text(l.expiry)}</button>)}</div>
        </>
      )}
      {lotKey && (
        <label class="field">{t('spray.qty', { unit: unitText })}
          <input class="input" value={qty} inputMode="decimal" autoComplete="off" disabled={qtyUnknown} data-testid="spray-qty" onInput={(e) => setQty((e.target as HTMLInputElement).value)} />
        </label>
      )}
      {lotQtyCopy !== undefined && !qtyUnknown && <button class="btn secondary" data-testid="spray-qty-calc" aria-describedby="spray-total-hint" onClick={() => setQty(lotQtyCopy)}>{lotQtyCopy} {perStr}</button>}   {/* ev-40 (2/2): a tap copies the hint's own total (area × the dose the person typed) into the quantity box, digit for digit; it never touches the dose, never fires by itself, and shows only when the dose unit is the lot's own unit (no conversion) */}
      {lotKey && <label class="field check"><input type="checkbox" checked={qtyUnknown} data-testid="spray-qty-unknown" onChange={(e) => { const on = (e.target as HTMLInputElement).checked; setQtyUnknown(on); if (on) setQty(''); }} />{t('spray.qty.unknown')}</label>}
      <details class="fold spray-more" data-testid="spray-more" open={moreOpen || hasOptional} onToggle={(e) => setMoreOpen((e.target as HTMLDetailsElement).open)}>
        <summary>{t('ui.spray.more')}</summary>
        <label class="field">{t('spray.water')}
          <input class="input" value={water} inputMode="decimal" autoComplete="off" onInput={(e) => setWater((e.target as HTMLInputElement).value)} />
        </label>
        <label class="field">{t('spray.note')}
          <input class="input" value={note} autoComplete="off" onInput={(e) => setNote((e.target as HTMLInputElement).value)} />
        </label>
        <label class="field">{t('spray.bbch')}<input class="input" value={bbch} inputMode="numeric" autoComplete="off" data-testid="spray-bbch" onInput={(e) => setBbch((e.target as HTMLInputElement).value)} /></label>
        <label class="field">{t('spray.prescription')}<input class="input" data-kind="code" value={prescription} autoComplete="off" data-testid="spray-prescription" onInput={(e) => setPrescription((e.target as HTMLInputElement).value)} /></label>
      </details>
      {r.ok && r.flags.length > 0 && (
        <div class="card" data-testid="spray-flags">
          {r.flags.map((f) => <span key={f} class={RED.includes(f) ? 'badge blocked' : 'badge warn'}>{t(FLAG_KEYS[f])}</span>)}
          {r.spray.phi_until === undefined && <small>{t('spray.phi.unknown')}</small>}
        </div>
      )}
      {failed && !r.ok && (r.errors.plantings || r.errors.product || r.errors.applicator) && <p class="msg error" role="alert" tabIndex={-1} data-testid="spray-error">{missingMessage(missing)}</p>}
      {failed && !r.ok && r.errors.dose && dose.trim() !== '' && <p class="msg error" role="alert" tabIndex={-1}>{t('spray.error.dose')}</p>}
      {failed && !r.ok && r.errors.mixedCrops && <p class="msg error" role="alert" tabIndex={-1} data-testid="spray-mixed-error">{t('spray.error.mixed')}</p>}
      {failed && !r.ok && r.errors.bbch && <p class="msg error" role="alert" tabIndex={-1}>{t('spray.bbch.error')}</p>}
      {failed && !r.ok && r.errors.qty && <p class="msg error" role="alert" tabIndex={-1}>{t('spray.error.qty')}</p>}
      {failed && !r.ok && r.errors.lateReason && <p class="msg error" role="alert" tabIndex={-1} data-testid="spray-late-error">{t('spray.late.error')}</p>}
      {failed && !r.ok && r.errors.overReason && <p class="msg error" role="alert" tabIndex={-1} data-testid="spray-over-error">{t('spray.over.error')}</p>}
      {failed && !r.ok && r.errors.doseReason && <p class="msg error" role="alert" tabIndex={-1} data-testid="spray-dose-error">{t('spray.dose.error')}</p>}
      {failed && !r.ok && r.errors.doseUnit && <p class="msg error" role="alert" tabIndex={-1} data-testid="spray-unit-error">{t('spray.error.unit')}</p>}
      {failed && !r.ok && r.errors.water && <p class="msg error" role="alert" tabIndex={-1}>{t('spray.error.water')}</p>}
      <SaveFailed failed={saveFailed} />
      {chosen.length > 0 && <ul class="spray-chosen" data-testid="spray-chosen">{chosen.map((p) => <li key={p.id} data-testid="spray-chosen-item">{plantingLabel(p)}</li>)}</ul>}   {/* dv-31: the plantings about to be recorded, each «crop · field», right above Save (the field heading has scrolled away by then) */}
      <SheetActions><button class={r.ok ? 'btn' : 'btn secondary'} data-testid="spray-save" onClick={() => void submit(() => save(false))} disabled={busy}>{t('spray.save')}</button></SheetActions>
      <button class="btn secondary" data-testid="spray-save-mix" onClick={() => void submit(() => save(true))} disabled={busy}>{t('spray.mix.more')}</button>
      <button class="btn secondary" onClick={() => onDone(false)}>{t('product.cancel')}</button>
    </section>
  );
}
