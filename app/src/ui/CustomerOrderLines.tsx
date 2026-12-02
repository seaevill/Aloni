import { useState } from 'preact/hooks';
import { formatDate, t } from '../i18n';
import { formatCrates } from '../i18n/format';
import type { LocalLine } from '../orders/customers';
import { useSubmit } from './useSubmit';

// hata-76: the order lines on a client's page. An own line that is still open can be corrected (the number REPLACES the old one) or cancelled (it stays in the list, marked «ακυρώθηκε»; nothing is deleted).
// Imported (Κλούβες) lines and lines already sent or cancelled have no buttons. Owner-only: this screen is behind the owner's «Άλλα → Πελάτες».
export interface OrderLine { key: string; d: string; crop: string; n: number; status: 'open' | 'sent' | 'cancelled'; /** an own line the owner may change */ own: boolean; /** the phone-only path: which sum of the order file this line is */ local?: LocalLine }
type Act = { key: string; kind: 'edit' | 'cancel' };

export function OrderLines({ lines, onCorrect, onCancel }: { lines: readonly OrderLine[]; onCorrect: (line: OrderLine, crates: string) => Promise<boolean>; onCancel: (line: OrderLine) => Promise<void> }) {
  const [act, setAct] = useState<Act | undefined>(undefined); const [val, setVal] = useState(''); const [bad, setBad] = useState(false); const [done, setDone] = useState<'corrected' | 'cancelled' | undefined>(undefined);
  const { busy, submit: guard } = useSubmit();
  const open = (a: Act, v = ''): void => { setAct(a); setVal(v); setBad(false); setDone(undefined); };
  return (
    <div>
      {lines.map((o) => {
        const live = o.status !== 'cancelled'; const mine = act?.key === o.key ? act : undefined;
        const text = t('ui.cust.line', { day: formatDate(o.d), crop: o.crop, n: formatCrates(o.n) });
        return (
          <div class="card" key={o.key} data-testid={live ? 'customer-order' : 'customer-order-cancelled'}>
            {o.status === 'open' ? text : <span class="muted">{live ? t('ui.cust.line.status', { line: text, status: t('ui.cust.is.sent') }) : <s>{t('ui.cust.line.status', { line: text, status: t('ui.cust.is.cancelled') })}</s>}</span>}
            {o.own && o.status === 'open' && !mine && (
              <div class="actions2">
                <button class="btn secondary" data-testid="order-edit" onClick={() => open({ key: o.key, kind: 'edit' }, String(o.n))}>{t('ui.cust.edit')}</button>
                <button class="btn secondary" data-testid="order-cancel" onClick={() => open({ key: o.key, kind: 'cancel' })}>{t('ui.cust.cancel')}</button>
              </div>
            )}
            {mine?.kind === 'edit' && (
              <div>
                <label class="field">{t('ui.cust.edit.crates')}<input class="input" inputMode="numeric" value={val} autoComplete="off" data-testid="order-edit-crates" onInput={(e) => setVal((e.target as HTMLInputElement).value)} /></label>
                {bad && <p class="msg error" role="alert" data-testid="order-edit-error">{t('ui.cust.err.crates')}</p>}
                <div class="actions2">
                  <button class="btn" data-testid="order-edit-save" disabled={busy} onClick={() => void guard(async () => { if (await onCorrect(o, val)) { setAct(undefined); setDone('corrected'); } else setBad(true); })}>{t('ui.cust.save')}</button>
                  <button class="btn secondary" data-testid="order-edit-close" onClick={() => setAct(undefined)}>{t('ui.sheet.close')}</button>
                </div>
              </div>
            )}
            {mine?.kind === 'cancel' && (
              <div>
                <p role="alert">{t('ui.cust.cancel.ask')}</p>
                <div class="actions2">
                  <button class="btn" data-testid="order-cancel-yes" disabled={busy} onClick={() => void guard(async () => { await onCancel(o); setAct(undefined); setDone('cancelled'); })}>{t('ui.cust.cancel.yes')}</button>
                  <button class="btn secondary" data-testid="order-cancel-no" onClick={() => setAct(undefined)}>{t('ui.cust.cancel.no')}</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {done !== undefined && <p class="msg" role="status" data-testid="order-change-done">{done === 'corrected' ? t('ui.cust.corrected') : t('ui.cust.cancelled.done')}</p>}
    </div>
  );
}
