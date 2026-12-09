import { useRef, useState } from 'preact/hooks';
import { SheetActions } from './ds';
import { dataVersion, db, realFarmId } from '../db';
import { buildAnalysis, EC_UNITS, TABLES, type EcUnit, type Kind } from '../analyses/analysis';
import { t, type I18nKey } from '../i18n';
import { archived } from '../parcels/parcel';
import { put } from '../repo';
import { useSubmit } from './useSubmit';
import { usePhotoPick } from './usePhotoPick';
import { SaveFailed } from './SaveFailed';
import type { Row } from '../db/schema';
import { MediaThumb } from './Photos';
import { showUndo } from './Toast';
import { BackBar } from './BackBar';

export const EC_UNIT_KEYS: Record<EcUnit, I18nKey> = { 'dS/m': 'analysis.ecUnit.ds', 'mS/cm': 'analysis.ecUnit.ms', 'uS/cm': 'analysis.ecUnit.us' };
const NONE = { date: false, ph: false, ec: false, ecUnit: false };

/** Add a soil or water analysis for a parcel: date (chosen), optional lab / pH / EC (with the report's unit) / notes / report photo. Offline, saves at once. */
export function AnalysisForm({ parcel, kind, onDone }: { parcel: Row; kind: Kind; onDone: () => void }) {
  const { busy, failed: saveFailed, submit } = useSubmit(true);
  const [v, setV] = useState({ sampledOn: '', lab: '', ph: '', ec: '', notes: '' });
  const [ecUnit, setEcUnit] = useState<EcUnit | undefined>(undefined);
  const { photoId, failed: photoFailed, pick, reset: resetPhoto } = usePhotoPick();
  const [bad, setBad] = useState(NONE);
  const file = useRef<HTMLInputElement>(null);
  const set = (k: keyof typeof v) => (e: Event) => setV({ ...v, [k]: (e.target as HTMLInputElement).value });
  const save = async () => {
    resetPhoto();
    const r = buildAnalysis({ parcelId: parcel.id, ...v, ecUnit, photoId }, realFarmId.value, new Date().toISOString(), crypto.randomUUID());
    if (!r.ok) { setBad({ date: r.date, ph: r.ph, ec: r.ec, ecUnit: r.ecUnit }); return; }
    await put(db, TABLES[kind], r.row, 'insert');
    dataVersion.value++;
    showUndo(t('analysis.saved'), async () => { await put(db, TABLES[kind], archived(r.row, new Date().toISOString())); dataVersion.value++; }, { where: true });
    onDone();
  };
  const titleKey: I18nKey = kind === 'soil' ? 'analysis.add.soil' : 'analysis.add.water';
  return (
    <section>
      <BackBar onBack={onDone} />
      <h1>{t(titleKey)}</h1>
      <label class="field">{t('analysis.date')}
        <input class="input" type="date" value={v.sampledOn} onInput={set('sampledOn')} />
      </label>
      {bad.date && <p class="msg error" role="alert">{t('analysis.error.date')}</p>}
      <label class="field">{t('analysis.lab')}
        <input class="input" value={v.lab} autoComplete="off" onInput={set('lab')} />
      </label>
      <label class="field">{t('analysis.ph')}
        <input class="input" value={v.ph} inputMode="decimal" autoComplete="off" onInput={set('ph')} />
      </label>
      {bad.ph && <p class="msg error" role="alert">{t('analysis.error.ph')}</p>}
      <label class="field">{t('analysis.ec')}
        <input class="input" value={v.ec} inputMode="decimal" autoComplete="off" onInput={set('ec')} />
      </label>
      {bad.ec && <p class="msg error" role="alert">{t('analysis.error.ec')}</p>}
      <h2>{t('analysis.ecUnit.title')}</h2>
      <div class="seg">
        {EC_UNITS.map((u) => <button key={u} aria-pressed={ecUnit === u} onClick={() => setEcUnit(u)}>{t(EC_UNIT_KEYS[u])}</button>)}
      </div>
      {bad.ecUnit && <p class="msg error" role="alert">{t('analysis.error.ecUnit')}</p>}
      <label class="field">{t('analysis.notes')}
        <input class="input" value={v.notes} autoComplete="off" onInput={set('notes')} />
      </label>
      <input ref={file} type="file" accept="image/*" hidden aria-hidden="true" tabIndex={-1} onChange={(e) => void pick(e)} />
      <button class="btn secondary" onClick={() => file.current?.click()}>{t('analysis.photo')}</button>
      {photoId && <div class="photos"><MediaThumb id={photoId} /></div>}
      <SaveFailed failed={saveFailed || photoFailed} />
      <SheetActions><button class="btn" data-testid="analysis-save" onClick={() => void submit(save)} disabled={busy}>{t('product.save')}</button></SheetActions>
      <button class="btn secondary" onClick={onDone}>{t('product.cancel')}</button>
    </section>
  );
}
