import { useState } from 'preact/hooks';
import { dataVersion, db } from '../db';
import { FILL_IN } from '../export/machine';
import { fillInSplit, type FillRecord } from '../export/fillin';
import type { RegisterData } from '../export/register';
import { formatDateTimeYear, t, tn, type I18nKey } from '../i18n';
import { put } from '../repo';
import type { Row } from '../db/schema';
import { nameOf } from './screens';
import { SprayCorrection } from './SprayCorrection';
import { Chip } from './ds';
import { useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';

const FILL_KEYS: Record<(typeof FILL_IN)[number], I18nKey> = { missing_product_name: 'register.fill.name', missing_treated_area: 'register.fill.area', missing_authorisation_number: 'register.fill.auth', missing_start_time: 'register.fill.start', missing_iacs_parcel_id: 'register.fill.iacs', missing_eppo_code: 'register.fill.eppo', missing_bbch_stage: 'register.fill.bbch', dose_not_per_area: 'register.fill.dose', missing_holder: 'info.controller.name' };
const joinDot = (parts: readonly string[]): string => parts.filter((x) => x !== '').join(' · ');
const itemId = (spray: string, code: string, parcel: string | undefined): string => `${spray}|${code}|${parcel ?? ''}`;
const text = (v: unknown): string => (typeof v === 'string' ? v : '');

/** «N records need completing»: each record with what it lacks, and a button that opens the place where the value is typed (product → number, field → ΟΣΔΕ code, spraying → correction row). Nothing is filled in by the app. */
export function RegisterFillIn({ data, readOnly, onParcel }: { data: RegisterData; readOnly: boolean; onParcel: (parcel: Row) => void }) {
  const [open, setOpen] = useState('');
  const [reg, setReg] = useState('');
  const [failedFor, setFailedFor] = useState('');       // hata-143k: the refusal belongs to the row that was saved, not to the next row opened
  const { busy, failed, submit } = useSubmit(true);
  const { fixable, needsSource } = fillInSplit(data);
  if (fixable.length === 0 && needsSource.length === 0) return null;
  const saveReg = (product: Row, id: string) => { setFailedFor(id); return submit(async () => {
    if (reg.trim() === '') return;
    await put(db, 'products', { ...product, reg_no: reg.trim() });
    dataVersion.value++; setOpen(''); setReg('');
  }); };
  // two lists (tp-3): what the owner types in here / what waits for the agronomist or a source (nothing to type: the EPPO code is empty on purpose). Both keep every record; no record is hidden.
  const list = (recs: FillRecord[], box: string, heading: string) => recs.length === 0 ? null : (
    <section class="card register-fillin" data-testid={box}>
      <h2 data-testid={`${box}-count`}>{heading}</h2>
      {recs.map((r) => {
        const spray = data.sprays.find((s) => s.id === r.sprayId);
        const product = data.products.find((p) => p.id === r.productId);
        const head = joinDot([product ? nameOf(product) : '', spray ? formatDateTimeYear(text(spray.sprayed_at)) : '']);
        return (
          <div class="register-fill-rec" key={r.sprayId} data-testid={`${box}-rec`}>
            <strong>{head}</strong>
            {r.items.map((i) => {
              const parcel = data.parcels.find((p) => p.id === i.parcelId);
              const id = itemId(r.sprayId, i.code, i.parcelId);
              const label = joinDot([t(FILL_KEYS[i.code]), parcel ? nameOf(parcel) : '']);
              return (
                <div class="register-fill-item" key={id} data-testid={`${box}-item`} data-code={i.code}>
                  <Chip tone="unknown">{label}</Chip>
                  {!readOnly && i.target === 'parcel' && parcel && <button class="btn secondary" data-testid="register-fill-go" onClick={() => onParcel(parcel)}>{t('spray.correct.open')}</button>}
                  {!readOnly && i.target === 'spray' && spray && open !== id && <button class="btn secondary" data-testid="register-fill-go" onClick={() => setOpen(id)}>{t('spray.correct.open')}</button>}
                  {!readOnly && i.target === 'product-reg' && product && open !== id && <button class="btn secondary" data-testid="register-fill-go" onClick={() => { setOpen(id); setReg(''); setFailedFor(''); }}>{t('spray.correct.open')}</button>}
                  {open === id && i.target === 'spray' && spray && <SprayCorrection spray={spray} onDone={() => setOpen('')} />}
                  {open === id && i.target === 'product-reg' && product && (
                    <div class="register-fill-edit">
                      <input class="input" value={reg} autoComplete="off" aria-label={t('register.fill.auth')} data-testid="register-fill-reg" onInput={(e) => setReg((e.target as HTMLInputElement).value)} />
                      <button class="btn" data-testid="register-fill-reg-save" disabled={busy || reg.trim() === ''} onClick={() => void saveReg(product, id)}>{t('product.save')}</button>
                      <SaveFailed failed={failed && failedFor === id} />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </section>
  );
  // the second heading reuses the existing words «… χρειάζονται συμπλήρωση» + «Πηγή (π.χ. ετικέτα, γεωπόνος)» (labeluse.source): the glossary has no term for «needs a source» yet (see PR)
  const fixHead = tn('register.fillcount', fixable.length);
  const sourceHead = joinDot([tn('register.fillcount', needsSource.length), t('labeluse.source')]);
  return <>{list(fixable, 'register-fillin', fixHead)}{list(needsSource, 'register-needsource', sourceHead)}</>;
}
