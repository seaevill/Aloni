import { useState } from 'preact/hooks';
import { dataVersion, db } from '../db';
import { fillInByCause, type CauseGroup } from '../export/fillin-cause';
import type { RegisterData } from '../export/register';
import { t, tn } from '../i18n';
import { put } from '../repo';
import type { Row } from '../db/schema';
import { nameOf } from './screens';
import { SaveFailed } from './SaveFailed';
import { useSubmit } from './useSubmit';

const joinDot = (parts: readonly string[]): string => parts.filter((x) => x !== '').join(' · ');
const total = (g: readonly CauseGroup[]): number => new Set(g.flatMap((x) => x.sprayIds)).size;

/** The same gaps as the per-record list below, grouped by what has to be typed (tp-4): one registration number per product closes every record of that product; one ΟΣΔΕ code per field closes every record on that field. Nothing is filled in by the app and no record is hidden: the per-record list stays underneath. */
export function RegisterFillByCause({ data, readOnly, onParcel }: { data: RegisterData; readOnly: boolean; onParcel: (parcel: Row) => void }) {
  const [open, setOpen] = useState<'' | 'auth' | 'iacs'>('');
  const [typing, setTyping] = useState('');
  const [reg, setReg] = useState('');
  const [failedFor, setFailedFor] = useState('');       // hata-143k: the refusal belongs to the row that was saved, not to the next row opened
  const { busy, failed, submit } = useSubmit(true);
  const { auth, iacs } = fillInByCause(data);
  if (auth.length === 0 && iacs.length === 0) return null;
  const saveReg = (product: Row) => { setFailedFor(product.id); return submit(async () => {
    if (reg.trim() === '') return;
    await put(db, 'products', { ...product, reg_no: reg.trim() });
    dataVersion.value++; setTyping(''); setReg('');
  }); };
  const head = (kind: 'auth' | 'iacs', label: string, n: number) => (
    <button type="button" class="btn secondary register-cause-head" data-testid={`register-cause-${kind}`} aria-expanded={open === kind} onClick={() => setOpen(open === kind ? '' : kind)}>
      <span>{joinDot([label, tn('register.fillcount', n)])}</span>
    </button>
  );
  return (
    <section class="card register-fillin register-cause" data-testid="register-cause">
      {auth.length > 0 && head('auth', t('register.fill.auth'), total(auth))}
      {open === 'auth' && auth.map((g) => {
        const product = data.products.find((p) => p.id === g.id);
        if (!product) return null;
        return (
          <div class="register-fill-item" key={g.id} data-testid="register-cause-item" data-cause="auth">
            <span>{joinDot([nameOf(product), tn('register.fillcount', g.sprayIds.length)])}</span>
            {!readOnly && typing !== g.id && <button class="btn secondary" data-testid="register-cause-go" onClick={() => { setTyping(g.id); setReg(''); setFailedFor(''); }}>{t('spray.correct.open')}</button>}
            {typing === g.id && (
              <div class="register-fill-edit">
                <input class="input" value={reg} autoComplete="off" aria-label={t('register.fill.auth')} data-testid="register-cause-reg" onInput={(e) => setReg((e.target as HTMLInputElement).value)} />
                <button class="btn" data-testid="register-cause-reg-save" disabled={busy || reg.trim() === ''} onClick={() => void saveReg(product)}>{t('product.save')}</button>
                <SaveFailed failed={failed && failedFor === g.id} />
              </div>
            )}
          </div>
        );
      })}
      {iacs.length > 0 && head('iacs', t('register.fill.iacs'), total(iacs))}
      {open === 'iacs' && iacs.map((g) => {
        const parcel = data.parcels.find((p) => p.id === g.id);
        if (!parcel) return null;
        return (
          <div class="register-fill-item" key={g.id} data-testid="register-cause-item" data-cause="iacs">
            <span>{joinDot([nameOf(parcel), tn('register.fillcount', g.sprayIds.length)])}</span>
            {!readOnly && <button class="btn secondary" data-testid="register-cause-go" onClick={() => onParcel(parcel)}>{t('spray.correct.open')}</button>}
          </div>
        );
      })}
    </section>
  );
}
