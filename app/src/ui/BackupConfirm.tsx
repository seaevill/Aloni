import { useState } from 'preact/hooks';
import { confirmBackupSaved, exportBackupNow, type PendingBackup } from '../backup/export';
import { t } from '../i18n';
import { Card } from './ds';
import { SaveFailed } from './SaveFailed';
import { useSubmit } from './useSubmit';

/** «Start a backup, then ask whether it was saved» for every place that takes one (Άλλα → Ρυθμίσεις και σύνδεση → Αντίγραφο δεδομένων, go-live, delete-this-phone). `panel` is the question; the backup counts only after «Το αποθήκευσα». */
export function useBackupExport(onSaved?: (p: PendingBackup) => void) {
  const [pending, setPending] = useState<PendingBackup | undefined>(undefined);
  const { busy, failed, submit } = useSubmit(true);   // hata-143l: a refused write of the backup time (or a refused read while the file is built) says so; nothing counts as saved and no question is asked for a file that was never made
  const start = () => submit(async () => { setPending(await exportBackupNow()); });
  const yes = () => submit(async () => { if (!pending) return; await confirmBackupSaved(pending); setPending(undefined); onSaved?.(pending); });
  const panel = pending ? (
    <Card testid="backup-confirm">
      <p>{t('backup.confirm', { name: pending.name, kb: pending.kb })}</p>
      <button type="button" class="btn" data-testid="backup-confirm-yes" disabled={busy} onClick={() => void yes()}>{t('backup.confirm.yes')}</button>
      <button type="button" class="btn secondary" data-testid="backup-confirm-retry" disabled={busy} onClick={() => void start()}>{t('backup.confirm.retry')}</button>
      <SaveFailed failed={failed} />
    </Card>
  ) : <SaveFailed failed={failed} />;
  return { start, panel };
}
