import { useEffect, useState } from 'preact/hooks';
import { SheetActions } from './ds';
import { dataVersion, db, realFarmId } from '../db';
import { CATALOG, cropRow, cropName } from '../crops/catalog';
import { lang, t, type I18nKey } from '../i18n';
import { fingerprint } from '@aloni/rules-core';
import { keepLinks, safetyChanged, supersede } from '../labels/label-use';
import { buildLabelUse, DOSE_UNITS, KINDS, readUse, toInput, type Field, type FieldName, type LabelUseInput } from '../labels/label-use';
import { archived } from '../parcels/parcel';
import { putMany, put } from '../repo';
import { useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';
import type { Row } from '../db/schema';
import type { DoseKind, DoseUnit } from '@aloni/rules-core';
import { showUndo } from './Toast';
import { BackBar } from './BackBar';

export const UNIT_KEYS: Record<DoseUnit, I18nKey> = {
  'ml/str': 'labeluse.unit.ml_str', 'g/str': 'labeluse.unit.g_str', 'l/str': 'labeluse.unit.l_str', 'kg/str': 'labeluse.unit.kg_str', 'ml/100l': 'labeluse.unit.ml_100l', 'g/100l': 'labeluse.unit.g_100l',
};
const KIND_KEYS: Record<DoseKind, I18nKey> = { single: 'labeluse.kind.single', range: 'labeluse.kind.range' };
const BLANK: Field = { notOnLabel: false, text: '' };

/** One label value: a box to type in, or the «Δεν αναγράφεται» switch (the label does not say). Empty is allowed and means «not filled in» = blocked. */
function ValueField({ labelKey, f, set, error, whole }: { labelKey: I18nKey; f: Field; set: (f: Field) => void; error: boolean; whole: boolean }) {
  const errorKey: I18nKey = whole ? 'labeluse.error.whole' : 'labeluse.error.decimal';
  return (
    <>
      <label class="field">{t(labelKey)}
        <input class="input" value={f.text} disabled={f.notOnLabel} inputMode={whole ? 'numeric' : 'decimal'} autoComplete="off" onInput={(e) => set({ notOnLabel: false, text: (e.target as HTMLInputElement).value })} />
      </label>
      {error && <p class="msg error" role="alert">{t(errorKey)}</p>}
      <button class="btn secondary" aria-pressed={f.notOnLabel} onClick={() => set({ notOnLabel: !f.notOnLabel, text: '' })}>{t('labeluse.notOnLabel')}</button>
    </>
  );
}

/** Add (or edit) what the label says for one product on one crop. Nothing is preselected; saving an incomplete label is fine, it is just blocked. */
export function LabelUseForm({ productId, taken, existing, onDone }: { productId: string; taken: ReadonlySet<string>; existing?: Row; onDone: () => void }) {
  const { busy, failed: saveFailed, submit } = useSubmit(true);
  const [v, setV] = useState<LabelUseInput>(existing ? toInput(existing) : { productId, cropId: '', target: '', source: '', kind: undefined, unit: undefined, doseMin: BLANK, doseMax: BLANK, phi: BLANK, rei: BLANK, maxApps: BLANK });
  const [slug, setSlug] = useState('');
  const [bad, setBad] = useState<ReadonlySet<FieldName | 'range'>>(new Set());
  const [cropMissing, setCropMissing] = useState(false);
  const [reason, setReason] = useState(''); const [reasonMissing, setReasonMissing] = useState(false);
  const [used, setUsed] = useState(false); // a spray has used it: the server freezes its values even while it is unsigned (0020)
  useEffect(() => { if (existing) void db.table('job_spray').filter((s) => s.label_use_id === existing.id).count().then((n) => setUsed(n > 0)); }, [existing?.id]);
  const wasSigned = !!existing?.sign_off || used; // a signed OR used label use is never edited in place: the change becomes a NEW label use with a reason
  const patch = (p: Partial<LabelUseInput>) => setV({ ...v, ...p });
  const crop = CATALOG.find((c) => c.slug === slug);

  const save = async () => {
    const now = new Date().toISOString();
    const cropRowValue = crop ? await cropRow(crop, realFarmId.value, now) : undefined;
    const usedNow = existing ? (await db.table('job_spray').filter((s) => s.label_use_id === existing.id).count()) > 0 : false;
    const wasSignedNow = !!existing?.sign_off || usedNow;
    const r = buildLabelUse({ ...v, cropId: existing ? v.cropId : cropRowValue?.id ?? '' }, realFarmId.value, now, wasSignedNow ? crypto.randomUUID() : existing?.id ?? crypto.randomUUID(), wasSignedNow ? now : existing ? String(existing.created_at) : now);
    if (!r.ok) { setBad(r.invalid); setCropMissing(r.crop); return; }
    const newCrop = cropRowValue && !(await db.crops.get(cropRowValue.id)) ? [{ table: 'crops', row: cropRowValue, op: 'insert' as const }] : [];
    if (existing && wasSignedNow) {
      if (fingerprint(readUse(existing)) === fingerprint(readUse(r.row)) && !safetyChanged(existing, r.row)) { onDone(); return; } // nothing changed: nothing to replace
      const sup = supersede(existing, r.row, reason, now);
      if (!sup) { setReasonMissing(true); return; }
      await putMany(db, [{ table: 'label_uses', row: sup.archivedOld, op: 'update' }, { table: 'label_uses', row: sup.replacement, op: 'insert' }]); // old archived + new, ONE transaction
      dataVersion.value++;
      showUndo(t('labeluse.saved'), async () => { await putMany(db, [{ table: 'label_uses', row: archived(sup.replacement, new Date().toISOString()), op: 'update' }, { table: 'label_uses', row: existing, op: 'update' }]); dataVersion.value++; }, { where: true });
      onDone();
      return;
    }
    await putMany(db, [...newCrop, { table: 'label_uses', row: existing ? keepLinks(existing, r.row) : r.row, op: existing ? 'update' : 'insert' }]); // the crop and its label details together
    dataVersion.value++;
    showUndo(t('labeluse.saved'), async () => { await put(db, 'label_uses', existing ?? archived(r.row, new Date().toISOString())); dataVersion.value++; }, { where: true });
    onDone();
  };

  const titleKey: I18nKey = existing ? 'labeluse.edit' : 'labeluse.add';
  const noteKey: I18nKey = existing?.sign_off ? 'labeluse.signed.note' : 'labeluse.used.note';
  return (
    <section>
      <BackBar onBack={onDone} />
      <h1>{t(titleKey)}</h1>
      {wasSigned && (
        <div class="card" data-testid="labeluse-signed-note">
          <p class="badge warn">{t(noteKey)}</p>
          <label class="field">{t('labeluse.reason')}<input class="input" value={reason} autoComplete="off" data-testid="labeluse-reason" onInput={(e) => setReason((e.target as HTMLInputElement).value)} /></label>
          {reasonMissing && reason.trim() === '' && <p class="msg error" role="alert">{t('labeluse.error.reason')}</p>}
        </div>
      )}
      {!existing && (
        <>
          <h2>{t('planting.crop')}</h2>
          <div class="seg two">
            {CATALOG.map((c) => <button key={c.slug} disabled={taken.has(c.slug)} aria-pressed={slug === c.slug} onClick={() => setSlug(c.slug)}>{cropName(c, lang.value)}</button>)}
          </div>
          {cropMissing && <p class="msg error" role="alert">{t('planting.error.crop')}</p>}
        </>
      )}

      <h2>{t('labeluse.kind.title')}</h2>
      <div class="seg two">
        {KINDS.map((k) => <button key={k} aria-pressed={v.kind === k} onClick={() => patch({ kind: k })}>{t(KIND_KEYS[k])}</button>)}
      </div>
      <h2>{t('labeluse.unit.title')}</h2>
      <div class="seg two">
        {DOSE_UNITS.map((u) => <button key={u} aria-pressed={v.unit === u} onClick={() => patch({ unit: u })}>{t(UNIT_KEYS[u])}</button>)}
      </div>

      <ValueField labelKey={v.kind === 'range' ? 'labeluse.dose.min' : 'labeluse.dose'} f={v.doseMin} set={(f) => patch({ doseMin: f })} error={bad.has('doseMin')} whole={false} />
      {v.kind === 'range' && <ValueField labelKey="labeluse.dose.max" f={v.doseMax} set={(f) => patch({ doseMax: f })} error={bad.has('doseMax')} whole={false} />}
      {bad.has('range') && <p class="msg error" role="alert">{t('labeluse.error.range')}</p>}
      <ValueField labelKey="labeluse.phi" f={v.phi} set={(f) => patch({ phi: f })} error={bad.has('phi')} whole />
      <ValueField labelKey="labeluse.rei" f={v.rei} set={(f) => patch({ rei: f })} error={bad.has('rei')} whole />
      <ValueField labelKey="labeluse.maxApps" f={v.maxApps} set={(f) => patch({ maxApps: f })} error={bad.has('maxApps')} whole />

      <label class="field">{t('labeluse.target')}
        <input class="input" value={v.target} autoComplete="off" onInput={(e) => patch({ target: (e.target as HTMLInputElement).value })} />
      </label>
      <label class="field">{t('labeluse.source')}
        <input class="input" value={v.source} autoComplete="off" onInput={(e) => patch({ source: (e.target as HTMLInputElement).value })} />
      </label>

      <SaveFailed failed={saveFailed} />
      <SheetActions><button class="btn" data-testid="labeluse-save" onClick={() => void submit(save)} disabled={busy}>{t('product.save')}</button></SheetActions>
      <button class="btn secondary" onClick={onDone}>{t('product.cancel')}</button>
    </section>
  );
}
