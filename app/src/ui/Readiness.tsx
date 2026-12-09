import { useState } from 'preact/hooks';
import { dataVersion, db, realFarmId } from '../db';
import { t, type I18nKey } from '../i18n';
import { loadController } from '../legal/controller';
import { putSetting } from '../repo';
import { SaveFailed } from './SaveFailed';
import { useSubmit } from './useSubmit';
import { useRead } from './useRead';
import { ErrorState } from './states';
import { BUSINESS_KEY, EXPECTED_MIGRATION, READINESS_KEY, readinessOf, type Business, type Confirmed, type ReadinessKey } from '../settings/readiness';
import type { Controller } from '../legal/controller';
import { Card } from './ds';
import { CheckStatus } from './CheckStatus';

const GAP = ' ';
const DEV: ReadonlySet<ReadinessKey> = new Set<ReadinessKey>(['migration', 'advisor']);
const LABELS: Record<ReadinessKey, I18nKey> = {
  controller: 'ready.controller', farm_name: 'ready.farm_name', vat: 'ready.vat', migration: 'ready.migration', advisor: 'ready.advisor',
};

/** Settings → «Σύνδεση λογαριασμού»: a checklist of what is still missing before sign-in and sync may be switched on. It lists; it never switches anything on. */
export function Readiness({ part }: { part: 'owner' | 'dev' }) {
  const [controller, setController] = useState<Controller | undefined>(undefined);
  const [business, setBusiness] = useState<Business | undefined>(undefined);
  const [confirmed, setConfirmed] = useState<Confirmed | undefined>(undefined);
  const [farmName, setFarmName] = useState('');
  const { busy, failed, submit } = useSubmit(true);     // hata-143k: a refused write is said on the card (nothing is shown as saved: the state changes only after the write)
  const ver = dataVersion.value;      // both halves re-read when either one saves
  // hata-149: one read of the three; unread is not «missing»: no checklist and no Save until they have been read (a name saved over an unread «business» would drop its tax number)
  const read = useRead(async () => {
    const c = await loadController(db); const b = (await db.settings.get(BUSINESS_KEY))?.value as Business | undefined; const f = (await db.settings.get(READINESS_KEY))?.value as Confirmed | undefined;
    setController(c); setBusiness(b); setFarmName(b?.farm_name ?? ''); setConfirmed(f);
  }, [ver]);
  const title = t(part === 'dev' ? 'ready.title.dev' : 'ready.title');
  const r = readinessOf({ controller, business, confirmed });
  const missing = r.items.filter((i) => !i.ok).length;
  const saveConfirmed = (next: Confirmed) => submit(async () => { await putSetting(db, realFarmId.value, READINESS_KEY, next); setConfirmed(next); dataVersion.value++; });
  const saveFarmName = () => submit(async () => { const next: Business = { ...business, farm_name: farmName.trim() }; await putSetting(db, realFarmId.value, BUSINESS_KEY, next); setBusiness(next); dataVersion.value++; });
  const ok = (k: ReadinessKey) => r.items.find((i) => i.key === k)?.ok === true;
  const body = (
    <>
      <strong>{title}</strong>
      {read.failed ? <ErrorState onRetry={read.retry} /> : <>
      <ul class="checklist">
        {r.items.filter((i) => DEV.has(i.key) === (part === 'dev')).map((i) => {
          return <li key={i.key} data-testid={`ready-${i.key}`} data-ok={i.ok ? 'yes' : 'no'}><CheckStatus ok={i.ok} />{GAP}{t(LABELS[i.key])}</li>;
        })}
      </ul>
      {part === 'owner' && read.loaded && !ok('farm_name') && (
        <>
          <label class="field">{t('ready.farm_name.input')}<input class="input" data-kind="name" value={farmName} autoComplete="off" data-testid="ready-farm-input" onInput={(e) => setFarmName((e.target as HTMLInputElement).value)} /></label>
          <button class="btn secondary" data-testid="ready-farm-set" disabled={busy} onClick={() => void saveFarmName()}>{t('product.save')}</button>
        </>
      )}
      {part === 'dev' && !ok('migration') && <button class="btn secondary" data-testid="ready-migration-confirm" disabled={busy || !read.loaded} onClick={() => void saveConfirmed({ ...confirmed, migration: EXPECTED_MIGRATION })}>{t('ready.migration.confirm', { v: EXPECTED_MIGRATION })}</button>}
      {part === 'dev' && !ok('advisor') && <button class="btn secondary" data-testid="ready-advisor-confirm" disabled={busy || !read.loaded} onClick={() => void saveConfirmed({ ...confirmed, advisor: true })}>{t('ready.advisor.confirm')}</button>}
      </>}
      <SaveFailed failed={failed} />
      {part === 'dev' && !read.failed && <p class={r.ready ? 'msg' : 'muted'} data-testid="ready-summary">{r.ready ? t('ready.all') : t('ready.some', { n: missing })}</p>}
    </>
  );
  return part === 'dev' ? <div data-testid="readiness-dev">{body}</div> : <Card testid="readiness">{body}</Card>;   // the developer part lives inside the «Για προγραμματιστές» card: cards never nest
}
