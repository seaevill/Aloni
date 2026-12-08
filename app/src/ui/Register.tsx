import { useEffect, useState } from 'preact/hooks';
import { activeFarm, db, realFarmId } from '../db';
import { loadController } from '../legal/controller';
import { putSetting } from '../repo';
import { MACHINE_COLUMNS, machineLines, toMachineCsv, toMachineJson, warningLines } from '../export/machine';
import { DEMO_FARM_ID } from '../config';
import { downloadText } from '../backup/download';
import { filterRegisterYear, registerYears } from '../export/year';
import { COLUMNS, registerLines, toCsv, type Column, type Fmt } from '../export/register';
import { formatDateTimeYear, formatLocalIso, t, type I18nKey } from '../i18n';
import { formatQty } from '../i18n/format';
import { FLAG_KEYS } from './SprayForm';
import { UNIT_KEYS } from './LabelUseForm';
import { nameOf, retry } from './screens';
import { ErrorState } from './states';
import { useRows } from './useRows';
import { useRead } from './useRead';
import { SaveFailed } from './SaveFailed';
import { useSubmit } from './useSubmit';
import type { Flag } from '../spray/spray';
import type { DoseUnit } from '@aloni/rules-core';
import { RegisterFillByCause } from './RegisterFillByCause';
import { RegisterFillIn } from './RegisterFillIn';
import { ParcelForm } from './ParcelForm';
import type { Row } from '../db/schema';
import { RegisterPrint } from './RegisterPrint';
import { BackBar } from './BackBar';
import { Chip } from './ds';
import './register-v2.css';

const COL_KEYS: Record<Column, I18nKey> = {
  start: 'register.col.start', lot: 'register.col.lot', when: 'register.col.when', parcel: 'register.col.parcel', crop: 'register.col.crop', area: 'register.col.area', product: 'register.col.product', reg_no: 'register.col.reg_no', dose: 'register.col.dose',
  unit: 'register.col.unit', qty: 'register.col.qty', water: 'register.col.water', applicator: 'register.col.applicator', label: 'register.col.label', phi_until: 'register.col.phi_until',
  rei_until: 'register.col.rei_until', flags: 'register.col.flags', note: 'register.col.note', late_reason: 'register.col.late_reason', record: 'register.col.record', amends: 'register.col.amends',
};
const LABEL_KEYS: Record<string, I18nKey> = { signed: 'register.label.signed', unsigned: 'labeluse.status.unsigned', changed: 'labeluse.status.changed', blocked: 'spray.flag.label_blocked', none: 'spray.flag.label_none' };
/** On screen the dates read «Πέμ 19 Νοε, 22:32»; the CSV keeps the plain local date and time. */
const FMT: Fmt = {
  when: formatLocalIso, num: (s) => (s ? formatQty(s) : ''), name: nameOf,
  flag: (f) => (f in FLAG_KEYS ? t(FLAG_KEYS[f as Flag]) : f), label: (s) => (s in LABEL_KEYS ? t(LABEL_KEYS[s]) : ''), unit: (u) => (u in UNIT_KEYS ? t(UNIT_KEYS[u as DoseUnit]) : ''),
};
/** The card shows these two in its head; the record id and the record it amends sit in a closed section (still in the CSV, JSON and print page). */
const CARD_HEAD = new Set<Column>(['product', 'when']);
const CARD_ID = new Set<Column>(['record', 'amends']);
const SCREEN: Fmt = { ...FMT, when: formatDateTimeYear };

/** The spray register for an inspection: a DRAFT, printable and downloadable as CSV. The app prepares it; a person checks and signs it. */

export function Register({ onBack }: { onBack: () => void }) {
  const [sprays, links, plantings, parcels, crops, products, workers] = [useRows('job_spray'), useRows('job_plantings'), useRows('plantings'), useRows('parcels'), useRows('crops'), useRows('products'), useRows('workers')]; const lots = useRows('stock_lots');
  const demo = activeFarm.value === DEMO_FARM_ID;
  // the tables load one after the other: a register drawn (or downloaded) before the last one has arrived would miss a product name or a field; nothing is shown or offered until all eight are in
  const all = [sprays, links, plantings, parcels, crops, products, workers, lots];
  const ready = all.every((q) => q.rows !== null);
  const lines = registerLines({ sprays: sprays.rows ?? [], links: links.rows ?? [], plantings: plantings.rows ?? [], parcels: parcels.rows ?? [], crops: crops.rows ?? [], products: products.rows ?? [], workers: workers.rows ?? [], lots: lots.rows ?? [] }, { ...SCREEN, missing: t('register.missing') });
  const [editParcel, setEditParcel] = useState<Row | undefined>(undefined);
  const [year, setYear] = useState<string | undefined>(undefined);   // the export year (tp-6): «all» by default, as before
  const [controller, setController] = useState<Awaited<ReturnType<typeof loadController>>>();
  const holder = controller?.name ?? '';
  const [storedVat, setStoredVat] = useState(''); const [vat, setVat] = useState(''); const [vatSaved, setVatSaved] = useState(false);
  // hata-149: the holder and the tax number are read together; unread is not «none»: no tax-number field, no Save and no download until both have been read (the register would carry an empty holder)
  const read = useRead(async () => { const c = await loadController(db); const b = (await db.settings.get('business'))?.value as { vat_id?: string } | undefined; setController(c); const saved = String(b?.vat_id ?? ''); setVat(saved); setStoredVat(saved); }, []);
  const vatSave = useSubmit(true);
  const exportReady = ready && read.loaded;
  const data = { sprays: sprays.rows ?? [], links: links.rows ?? [], plantings: plantings.rows ?? [], parcels: parcels.rows ?? [], crops: crops.rows ?? [], products: products.rows ?? [], workers: workers.rows ?? [], lots: lots.rows ?? [] };
  const years = registerYears(data.sprays);
  const exportData = filterRegisterYear(data, year);   // only the downloads follow the year; the screen, the print and the fill-in lists keep every record
  const suffix = year === undefined ? '' : '-' + year;
  const csvLines = registerLines(exportData, { ...FMT, missing: t('register.missing') });
  if (editParcel) return <ParcelForm existing={editParcel} onDone={() => setEditParcel(undefined)} />;
  const stamp = formatLocalIso(new Date().toISOString());
  const day = stamp.split(' ')[0];
  const holderLine = t('register.holder', { name: holder || t('register.holder.none'), vat: vat || t('register.holder.none') });
  const machine = () => { const m = machineLines(exportData, { name: holder, vatId: vat }); downloadText(`aloni-${demo ? 'demo-' : ''}register-machine${suffix}-${day}.csv`, toMachineCsv(MACHINE_COLUMNS, m.map((l) => MACHINE_COLUMNS.map((c) => l[c]))), 'text/csv;charset=utf-8'); };
  const json = () => downloadText(`aloni-${demo ? 'demo-' : ''}register-machine${suffix}-${day}.json`, toMachineJson(exportData, { name: holder, vatId: vat }, new Date().toISOString()), 'application/json;charset=utf-8');
  const warnings = () => downloadText(`aloni-${demo ? 'demo-' : ''}register-warnings${suffix}-${day}.csv`, toMachineCsv(['record_id', 'warning_code'], warningLines(exportData, { name: holder, vatId: vat }).map((w) => [w.record_id, w.warning_code])), 'text/csv;charset=utf-8');
  const csv = () => downloadText(`aloni-${demo ? 'demo-' : ''}psekasmoi-prosxedio${suffix}-${stamp.split(' ')[0]}.csv`, toCsv(`${t('register.draft')} — ${holderLine}`, COLUMNS.map((c) => t(COL_KEYS[c])), csvLines), 'text/csv;charset=utf-8');
  return (
    <section class="register detail" data-testid="register">
      <BackBar onBack={onBack} />
      <h1 tabIndex={-1}>{t('register.title')}{demo && <span class="badge">{t('badge.demo')}</span>}</h1>
      <div class="register-draft"><Chip tone="unsigned" testid="register-draft">{t('register.draft.screen')}</Chip></div>
      {all.some((q) => q.failed) && <ErrorState onRetry={retry} />}
      {ready && <RegisterFillByCause data={data} readOnly={demo} onParcel={setEditParcel} />}
      {ready && <RegisterFillIn data={data} readOnly={demo} onParcel={setEditParcel} />}
      <p class="muted">{t('register.generated', { d: formatDateTimeYear(new Date().toISOString()) })}</p>
      {read.loaded && <p class="muted" data-testid="register-holder">{holderLine}</p>}   {/* hata-149 part 2: unread is not «[δεν έχει οριστεί]» (the holder and the tax number are read together, above) */}
      {read.failed ? <div class="noprint" data-testid="register-vat-unread"><ErrorState onRetry={read.retry} /></div> : !demo && read.loaded && (
        <>
        <label class="field noprint" data-testid="register-vat-field">{t('register.vat')}
          <input class="input" value={vat} autoComplete="off" data-testid="register-vat" onInput={(e) => { setVat((e.target as HTMLInputElement).value); setVatSaved(false); }} />
          <button class="btn secondary" disabled={vatSave.busy} onClick={() => void vatSave.submit(async () => { setVatSaved(false); const next = vat.trim(); const now = (await db.settings.get('business'))?.value as object | undefined; await putSetting(db, realFarmId.value, 'business', { ...now, vat_id: next }); setVatSaved(true); setStoredVat(next); })}>{t('register.vat.save')}</button>
          {vatSaved && <span class="msg" role="status">{t('register.vat.saved')}</span>}
          <SaveFailed failed={vatSave.failed} />
        </label></>
      )}
      {years.length > 1 && (
        <div class="seg noprint" role="group" aria-label={t('ui.money.year')} data-testid="register-years">
          <button aria-pressed={year === undefined} data-testid="register-year-all" onClick={() => setYear(undefined)}>{t('stock.filter.all', { n: lines.length })}</button>
          {years.map((y) => <button key={y} aria-pressed={year === y} data-testid={'register-year-' + y} onClick={() => setYear(y)}>{y}</button>)}
        </div>
      )}
      <div class="noprint register-actions">
        <button class="btn" data-testid="register-csv" disabled={!exportReady} onClick={csv}>{t('register.csv')}</button>
        <button class="btn" data-testid="register-json" disabled={!exportReady} onClick={json}>{t('register.json')}</button>
        <button class="btn secondary" data-testid="register-csv-machine" disabled={!exportReady} onClick={machine}>{t('register.csv.machine')}</button>
        <button class="btn secondary" data-testid="register-print" disabled={!exportReady} onClick={() => window.print()}>{t('register.print')}</button>
        <button class="btn secondary" data-testid="register-csv-warnings" disabled={!exportReady} onClick={warnings}>{t('register.csv.warnings')}</button>
      </div>
      {ready && lines.length === 0 && <p class="muted" data-testid="register-empty">{t('register.empty')}</p>}
      {ready && lines.map((l, i) => (
        <div class="card register-record" key={`${l.record}-${i}`} data-testid="register-line">
          {(l.product || l.when) && <div class="register-record-head">
            {l.product && <h2 data-testid="register-record-product">{l.product}</h2>}
            {l.when && <small data-testid="register-record-end">{t('labeluse.line', { name: t('register.col.when'), value: l.when })}</small>}
          </div>}
          {COLUMNS.filter((c) => !CARD_HEAD.has(c) && !CARD_ID.has(c) && !(c === 'unit' && l.dose && l.unit) && l[c]).map((c) => <small key={c}>{t('labeluse.line', { name: t(COL_KEYS[c]), value: c === 'dose' && l.unit ? `${l.dose}\u00A0${l.unit}` : l[c] })}</small>)}   {/* dv-26: dose and its unit on one line (the strings are the stored ones, never rounded) */}
          {COLUMNS.some((c) => CARD_ID.has(c) && l[c]) && <details class="register-id" data-testid="register-id">
            <summary>{t('register.col.record')}</summary>
            {COLUMNS.filter((c) => CARD_ID.has(c) && l[c]).map((c) => <small key={c}>{t('labeluse.line', { name: t(COL_KEYS[c]), value: l[c] })}</small>)}
          </details>}
        </div>
      ))}
      {read.loaded && <RegisterPrint data={data} demo={demo} name={holder} address={controller?.address ?? ''} phone={controller?.phone ?? ''} vat={storedVat} />}
      <p class="sign">{t('register.sign')}</p>
    </section>
  );
}
