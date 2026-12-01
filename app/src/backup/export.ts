import { db, lastBackupAt, realFarmId } from '../db';
import { makeBackup, markBackupDone } from '../repo/backup';
import { APP_VERSION } from '../version';
import { downloadText } from './download';

/** A backup file that was handed to the phone but is NOT yet counted: the phone can cancel the save sheet, so only the owner's «Το αποθήκευσα» makes it a backup (hata-52). */
export interface PendingBackup { name: string; kb: number; records: number; at: string }

/** Builds the backup of the real farm and hands it to the phone (download / share sheet). It does NOT record a backup time: that happens in `confirmBackupSaved`, after the owner says the file was saved. */
export async function exportBackupNow(): Promise<PendingBackup> {
  const farm = await db.farms.get(realFarmId.value);
  const b = await makeBackup(db, { id: realFarmId.value, name: farm?.name ?? '' }, APP_VERSION);
  const at = new Date().toISOString();
  const name = `aloni-backup-${at.slice(0, 10)}.json`;
  const text = JSON.stringify(b);
  downloadText(name, text);
  const bytes = new TextEncoder().encode(text).length;   // whole KB (cut, not rounded), only so the owner can recognise the file
  return { name, kb: Math.max(1, (bytes - (bytes % 1024)) / 1024), records: Object.values(b.tables).flat().length + b.settings.length, at };
}

/** The owner confirmed the file was saved: only now the backup counts (the Σήμερα reminder, the go-live «fresh backup» check, the delete-this-phone check). */
export async function confirmBackupSaved(p: PendingBackup): Promise<void> {
  await markBackupDone(db, p.at);
  lastBackupAt.value = p.at;
}
