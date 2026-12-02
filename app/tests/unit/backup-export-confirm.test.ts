import 'fake-indexeddb/auto';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// hata-52 (QA review F2): the file starting to download is NOT the backup being saved. The phone can cancel the save sheet.
const downloads: string[] = [];
vi.mock('../../src/backup/download', () => ({ downloadText: (name: string) => { downloads.push(name); } }));

import { db, lastBackupAt } from '../../src/db';
import { confirmBackupSaved, exportBackupNow } from '../../src/backup/export';

beforeEach(async () => { downloads.length = 0; await db.settings.delete('last_backup_at'); lastBackupAt.value = undefined; });

describe('the backup counts as done only after the user says the file was saved', () => {
  it('exporting without a confirmation does not record a backup time', async () => {
    await exportBackupNow();
    expect(downloads).toHaveLength(1);                                        // the file was handed to the phone
    expect(await db.settings.get('last_backup_at')).toBeUndefined();          // but nothing says it was saved
    expect(lastBackupAt.value).toBeUndefined();
  });
  it('«Το αποθήκευσα» records the time of the file that was made', async () => {
    const p = await exportBackupNow();
    await confirmBackupSaved(p);
    expect((await db.settings.get('last_backup_at'))?.value).toBe(p.at);
    expect(lastBackupAt.value).toBe(p.at);
  });
});
