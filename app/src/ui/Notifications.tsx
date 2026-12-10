import { useState } from 'preact/hooks';
import { dataVersion, db, realFarmId } from '../db';
import { t } from '../i18n';
import { DEFAULT_NOTIFY, validTime, type NotifySettings } from '../notify/policy';
import { PUSH, pushSupport, subscribe, unsubscribe, type PushSupport } from '../notify/push';
import { noticeOf, RULE_IDS, SIGNOFF_KEY, type RuleId, type RuleNotice } from '../notify/rules';
import { putSetting } from '../repo';
import { SaveFailed } from './SaveFailed';
import { ErrorState } from './states';
import { useRead } from './useRead';
import { Card, Status, type Tone } from './ds';

const KEY = 'notifications';
const RULE_NAME: Record<RuleId, () => string> = {
  spray_win: () => t('rule.spray_win'),
  phi: () => t('rule.phi'),
  phi_guard: () => t('rule.phi_guard'),
  rei: () => t('rule.rei'),
  rot: () => t('rule.rot'),
  reg: () => t('rule.reg'),
  stock: () => t('rule.stock'),
  frost: () => t('rule.frost'),
  dm_spin: () => t('rule.dm_spin'),
  lwd: () => t('rule.lwd'),
  n: () => t('rule.n'),
  irr: () => t('rule.irr'),
  salt: () => t('rule.salt'),
  sow: () => t('rule.sow'),
  harv_fc: () => t('rule.harv_fc'),
  gap: () => t('rule.gap'),
};
const NOTICE_TEXT: Record<RuleNotice, () => string> = {
  unsigned: () => t('notify.rules.unsigned'),
  allowed: () => t('notify.rules.allowed'),
  quiet: () => t('notify.rules.quiet'),
  off: () => t('notify.rules.off'),
};

/** dv-33: the look of each rule's state. An unsigned rule is ALWAYS the «unsigned» status (pen-off icon, 2 px solid edge); the state itself still comes from noticeOf (signed sign-off + the switch + quiet hours). */
const NOTICE_KIND: Record<RuleNotice, Tone> = { unsigned: 'unsigned', allowed: 'info', quiet: 'info', off: 'info' };
const chipWord = (n: RuleNotice): string => (n === 'unsigned' ? t('labeluse.status.unsigned') : NOTICE_TEXT[n]());

/** Άλλα → Ρυθμίσεις και σύνδεση → «Ειδοποιήσεις»: the on/off switch and the quiet hours. Nothing is SENT by the app yet (M4); signed rules only, outside the quiet hours, when it does. */
export function Notifications() {
  const [s, setS] = useState<NotifySettings>(DEFAULT_NOTIFY);
  const [signoffs, setSignoffs] = useState<Record<string, unknown>>({});
  const [bad, setBad] = useState(false); const [failed, setFailed] = useState(false); const [typed, setTyped] = useState<Partial<NotifySettings>>({}); const [msg, setMsg] = useState<PushSupport | 'saved' | undefined>(undefined);
  const read = useRead(async () => { const [a, b] = [await db.settings.get(KEY), await db.settings.get(SIGNOFF_KEY)]; if (a?.value) setS({ ...DEFAULT_NOTIFY, ...(a.value as Partial<NotifySettings>) }); if (b?.value) setSignoffs(b.value as Record<string, unknown>); }, []);   // hata-149: unread settings are not the defaults: nothing can be changed (or shown as «unsigned») until both have been read
  const support = pushSupport({ hasServiceWorker: 'serviceWorker' in navigator, hasPush: 'PushManager' in window, permission: typeof Notification === 'undefined' ? undefined : Notification.permission }, PUSH.vapidPublicKey);
  /** hata-143c: the settings (and so the rule notes below) change on screen only once the write is done. A refused write says so, leaves the stored settings as they were and keeps what was typed in the time field. */
  const save = async (next: NotifySettings): Promise<boolean> => {
    if (!validTime(next.quietFrom) || !validTime(next.quietTo)) { setBad(true); return false; }
    setBad(false); setTyped({ quietFrom: next.quietFrom, quietTo: next.quietTo });
    try { await putSetting(db, realFarmId.value, KEY, next); } catch { setFailed(true); setMsg(undefined); return false; }
    setFailed(false); setS(next); setTyped({}); dataVersion.value++; setMsg('saved');
    return true;
  };
  const toggle = async () => {
    if (s.enabled) { if (await save({ ...s, enabled: false })) await unsubscribe(db); return; }   // switched off first: if that write is refused the push subscription is not dropped behind a switch that still says «on»
    if (support !== 'ready') { setMsg(support); return; }
    if (await subscribe(db, PUSH.vapidPublicKey)) await save({ ...s, enabled: true }); else setMsg('denied');
  };
  const notices = RULE_IDS.map((id) => [id, noticeOf(signoffs, id, new Date(), s)] as const);   // the state of every rule, decided by noticeOf only
  return (
    <Card testid="notifications">
      <strong>{t('notify.title')}</strong>
      <p class="muted">{t('notify.note')}</p>
      {read.failed ? <ErrorState onRetry={read.retry} /> : <>
      <button class="btn secondary" data-testid="notify-toggle" aria-pressed={s.enabled} disabled={!read.loaded} onClick={() => void toggle()}>{s.enabled ? t('notify.off') : t('notify.on')}</button>
      <label class="field">{t('notify.quiet.from')}<input class="input" type="time" value={typed.quietFrom ?? s.quietFrom} data-testid="quiet-from" disabled={!read.loaded} onInput={(e) => void save({ ...s, ...typed, quietFrom: (e.target as HTMLInputElement).value })} /></label>
      <label class="field">{t('notify.quiet.to')}<input class="input" type="time" value={typed.quietTo ?? s.quietTo} data-testid="quiet-to" disabled={!read.loaded} onInput={(e) => void save({ ...s, ...typed, quietTo: (e.target as HTMLInputElement).value })} /></label>
      <strong>{t('notify.rules.title')}</strong>
      {notices.some(([, n]) => n === 'unsigned') && <p class="ds-muted" data-testid="notify-rules-note">{t('notify.rules.unsigned')}</p>}
      <div class="rule-list" data-testid="notify-rules">
        {notices.map(([id, n]) => (
          <div key={id} class="rule-row" data-testid={`rule-${id}`} data-notice={n}><span class="rule-name">{RULE_NAME[id]()}</span><Status kind={NOTICE_KIND[n]}>{chipWord(n)}</Status></div>
        ))}
      </div>
      </>}
      {bad && <p class="msg error" role="alert">{t('notify.error.time')}</p>}
      <SaveFailed failed={failed} />
      {msg === 'saved' && <p class="muted" role="status" data-testid="notify-saved">{t('notify.saved')}</p>}
      {msg === 'no_key' && <p class="muted" role="status" data-testid="notify-nokey">{t('notify.nokey')}</p>}
      {msg === 'unsupported' && <p class="muted" role="status">{t('notify.unsupported')}</p>}
      {msg === 'denied' && <p class="muted" role="status">{t('notify.denied')}</p>}
    </Card>
  );
}
