import { useEffect, useRef, useState } from 'preact/hooks';
import { dataVersion, db, activeFarm, lastBackupAt, realFarmId } from '../db';
import { formatDate, t, type I18nKey } from '../i18n';
import { backupRowShown, onIos, isStandalone, storageWarnings } from '../backup/warnings';
import { hasRealRecords } from '../backup/records';
import { openBackup, tab } from './nav';
import { useBackupExport } from './BackupConfirm';
import { pendingOps } from '../repo';
import { BackupError, makeBackup, markBackupDone, parseBackup, restoreBackup, type BackupErrorCode } from '../repo/backup';
import { APP_VERSION } from '../version';
import { Icon } from './icons/Icon';
import { Card } from './ds';

const ERROR_KEYS: Record<BackupErrorCode, I18nKey> = {
  format: 'backup.error.format', version: 'backup.error.version', sha256: 'backup.error.sha256', demo: 'backup.error.demo', conflict: 'backup.error.conflict', sync_pending: 'backup.error.sync_pending',
};

const goBackup = (): void => { openBackup.value = true; tab.value = 'more'; };

/** Does the real farm hold records, and is the Demo farm the one on screen? */
function useRealFarm(): [boolean, boolean] {
  const [hasRecords, setHasRecords] = useState(false);
  const farm = realFarmId.value;
  useEffect(() => { let live = true; if (farm) void hasRealRecords(db, farm).then((r) => { if (live) setHasRecords(r); }); return () => { live = false; }; }, [farm, dataVersion.value]);
  return [hasRecords, activeFarm.value !== farm];
}

/** The backup-age row (Σήμερα and every other screen): real farm with records or unsent changes, last backup missing or older than 7 days, one tap to the backup page. Never on the Demo farm. */
export function BackupBanner() {
  const [hasRecords, demo] = useRealFarm();
  if (!backupRowShown({ demo, hasRecords, pending: pendingOps.value, last: lastBackupAt.value, now: Date.now() })) return null;
  return (
    <p class="chip backup-row" role="alert" data-testid="backup-stale">
      <span>{t('backup.stale')}</span>
      <button type="button" class="btn quiet" data-testid="backup-stale-go" onClick={goBackup}>{t('backup.title')}</button>
    </p>
  );
}

/** The storage warnings of this phone (not on the Home Screen on iOS; storage not persistent): ONE source for the backup page and the line on Σήμερα. */
function useStorageWarnings() {
  const [persisted, setPersisted] = useState<boolean | undefined>(undefined);
  useEffect(() => { void navigator.storage?.persisted?.().then(setPersisted); }, []);
  return storageWarnings({ standalone: isStandalone(), ios: onIos(), persisted });
}

/** Σήμερα, below the safety lines: ONE quiet line (muted, not red) saying the data may be lost on this phone, with one tap to the backup page. Never on the Demo farm. */
export function StorageLine() {
  const warnings = useStorageWarnings();
  const [hasRecords, demo] = useRealFarm();
  if (demo || !(hasRecords || pendingOps.value) || !warnings.length) return null;
  return <button type="button" class="muted tasks-counts" onClick={goBackup}>{t(warnings[0]!)}</button>;
}

/** Άλλα → Ρυθμίσεις και σύνδεση → «Αντίγραφο δεδομένων»: «Μόνο σε αυτό το τηλέφωνο · τελευταίο αντίγραφο: …», export, restore, and the Home-Screen / storage warnings. */
export function Backup() {
  const [msg, setMsg] = useState('');
  const file = useRef<HTMLInputElement>(null);
  const warnings = useStorageWarnings();
  const last = lastBackupAt.value;

  const exp = useBackupExport((p) => setMsg(t('backup.exported', { n: p.records })));
  const restore = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    if (!f) return;
    try {
      const r = await restoreBackup(db, parseBackup(await f.text()), realFarmId.value);
      realFarmId.value = r.farmId;
      activeFarm.value = r.farmId;
      dataVersion.value++;
      const list = r.skipped.slice(0, 8).map((x) => x.label).join(', ');
      setMsg(r.skipped.length ? `${t('backup.restored', { added: r.added, updated: r.updated, same: r.same })} ${t('backup.skipped', { n: r.skipped.length, list })}` : t('backup.restored', { added: r.added, updated: r.updated, same: r.same }));
    } catch (err) {
      setMsg(err instanceof BackupError ? t(ERROR_KEYS[err.code]) : t('state.error'));
    }
    input.value = '';
  };

  return (
    <>
      <h2>{t('backup.title')}</h2>
      <Card>
        {warnings.map((w) => <p class="draft" role="note" key={w}>{t(w)}</p>)}
        <p class="ds-muted" data-testid="backup-note">{t('backup.note', { when: last ? formatDate(last.slice(0, 10)) : t('backup.never') })}</p>
        <p class="ds-muted" data-testid="backup-sensitive">{t('backup.sensitive')}</p>
        <button class="btn secondary" onClick={() => void exp.start()}><span class="btn-ico" aria-hidden="true"><Icon name="export" size="var(--icon-md)" /></span>{t('backup.export')}</button>
        <button class="btn secondary" onClick={() => file.current?.click()}>{t('backup.restore')}</button>
        <input ref={file} type="file" accept="application/json,.json" hidden onChange={(e) => void restore(e)} />
        {msg && <p class="msg" role="status" data-testid="backup-msg">{msg}</p>}
      </Card>
      {exp.panel}
    </>
  );
}
