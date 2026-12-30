import { useLayoutEffect, useState } from 'preact/hooks';
import { formatDate, t } from '../i18n';
import { formatCrates } from '../i18n/format';
import type { LocalLine } from '../orders/customers';
import { useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';

// hata-76: the order lines on a client's page. An own line that is still open can be corrected (the number REPLACES the old one) or cancelled (it stays in the list, marked «ακυρώθηκε»; nothing is deleted).
// Imported (Κλούβες) lines and lines already sent or cancelled have no buttons. Owner-only: this screen is behind the owner's «Παραγγελίες → Πελάτες».
export interface OrderLine { key: string; d: string; crop: string; n: number; status: 'open' | 'sent' | 'cancelled'; /** an own line the owner may change */ own: boolean; /** the phone-only path: which sum of the order file this line is */ local?: LocalLine }
type Act = { key: string; kind: 'edit' | 'cancel'; /** the phone-only path */ local: boolean };
/** hata-88: which line was changed, so its confirmation is printed on that line (the history can be ~50 rows long; a message under all of them is off screen). A cancel on the phone-only path re-keys the line, so it is also found by day and crop. */
type Done = { kind: 'corrected' | 'cancelled'; key: string; d: string; crop: string };
const doneOn = (d: Done | undefined, o: OrderLine): boolean => d !== undefined && (o.key === d.key || (d.kind === 'cancelled' && o.status === 'cancelled' && o.d === d.d && o.crop === d.crop));

export function OrderLines({ lines, onCorrect, onCancel }: { lines: readonly OrderLine[]; onCorrect: (line: OrderLine, crates: string) => Promise<boolean>; onCancel: (line: OrderLine) => Promise<void> }) {
  const [act, setAct] = useState<Act | undefined>(undefined); const [val, setVal] = useState(''); const [bad, setBad] = useState(false); const [done, setDone] = useState<Done | undefined>(undefined);
  const { busy, failed, submit: guard } = useSubmit(true);   // hata-143d: a refused correction / cancel keeps the form open and says so
  const open = (a: Act, v = ''): void => { setAct(a); setVal(v); setBad(false); setDone(undefined); if (failed) void guard(() => undefined); };   // hata-200: another question does not start with the last one's «something went wrong»
  // hata-201: the line of an open question is gone (refused: the message stays): the question is over, so a later line with the same key does not open with it. Phone-only: a server line is missing only while the list is unread, and its form (with what was typed) comes back.
  useLayoutEffect(() => { if (act?.local && act.key !== '' && !lines.some((o) => o.key === act.key)) setAct({ ...act, key: '' }); });
  const doneText = (): string => (done?.kind === 'corrected' ? t('ui.cust.corrected') : t('ui.cust.cancelled.done'));
  const doneIdx = lines.findIndex((o) => doneOn(done, o));   // -1: the line is gone from the list, the message stays under it
  return (
    <div>
      {lines.map((o, i) => {
        const live = o.status !== 'cancelled'; const mine = act?.key === o.key ? act : undefined;
        const text = t('ui.cust.line', { day: formatDate(o.d), crop: o.crop, n: formatCrates(o.n) });
        return (
          <div class="card" key={o.key} data-testid={live ? 'customer-order' : 'customer-order-cancelled'}>
            {o.status === 'open' ? text : <span class="muted">{live ? t('ui.cust.line.status', { line: text, status: t('ui.cust.is.sent') }) : <s>{t('ui.cust.line.status', { line: text, status: t('ui.cust.is.cancelled') })}</s>}</span>}
            {o.own && o.status === 'open' && !mine && (
              <div class="actions2">
                <button class="btn secondary" data-testid="order-edit" onClick={() => open({ key: o.key, kind: 'edit', local: o.local !== undefined }, String(o.n))}>{t('ui.cust.edit')}</button>
                <button class="btn secondary" data-testid="order-cancel" onClick={() => open({ key: o.key, kind: 'cancel', local: o.local !== undefined })}>{t('ui.cust.cancel')}</button>
              </div>
            )}
            {mine?.kind === 'edit' && (
              <div>
                <label class="field">{t('ui.cust.edit.crates')}<input class="input" inputMode="numeric" value={val} autoComplete="off" data-testid="order-edit-crates" onInput={(e) => setVal((e.target as HTMLInputElement).value)} /></label>
                {bad && <p class="msg error" role="alert" data-testid="order-edit-error">{t('ui.cust.err.crates')}</p>}
                <SaveFailed failed={failed} />
                <div class="actions2">
                  <button class="btn" data-testid="order-edit-save" disabled={busy} onClick={() => void guard(async () => { setBad(false); if (await onCorrect(o, val)) { setAct(undefined); setDone({ kind: 'corrected', key: o.key, d: o.d, crop: o.crop }); } else setBad(true); })}>{t('ui.cust.save')}</button>
                  <button class="btn secondary" data-testid="order-edit-close" onClick={() => setAct(undefined)}>{t('ui.sheet.close')}</button>
                </div>
              </div>
            )}
            {i === doneIdx && !mine && <p class="msg" role="status" data-testid="order-change-done">{doneText()}</p>}
            {mine?.kind === 'cancel' && (
              <div>
                <p role="alert">{t('ui.cust.cancel.ask')}</p>
                <SaveFailed failed={failed} />
                <div class="actions2">
                  <button class="btn" data-testid="order-cancel-yes" disabled={busy} onClick={() => void guard(async () => { await onCancel(o); setAct(undefined); setDone({ kind: 'cancelled', key: o.key, d: o.d, crop: o.crop }); })}>{t('ui.cust.cancel.yes')}</button>
                  <button class="btn secondary" data-testid="order-cancel-no" onClick={() => setAct(undefined)}>{t('ui.cust.cancel.no')}</button>
                </div>
              </div>
            )}
          </div>
        );
      })}
      {act !== undefined && !lines.some((o) => o.key === act.key) && <SaveFailed failed={failed} />}{/* hata-200: the line was gone when the list was read again: the refusal is still said */}
      {done !== undefined && doneIdx < 0 && <p class="msg" role="status" data-testid="order-change-done">{doneText()}</p>}
    </div>
  );
}
