import { describe, expect, it } from 'vitest';
import { storageLineShown, storageWarnings } from '../../src/backup/warnings';

// hata-72: the line on Σήμερα uses the SAME warnings as the backup page; it only adds «real farm» and «something to lose».
const risky = storageWarnings({ ios: true, standalone: false, persisted: false });
describe('storageLineShown', () => {
  it('shows for a real farm with records when iOS is not installed or storage is not persistent', () => {
    expect(storageLineShown({ demo: false, hasRecords: true, pending: 0, warnings: risky })).toBe(true);
    expect(storageLineShown({ demo: false, hasRecords: false, pending: 2, warnings: storageWarnings({ ios: false, standalone: false, persisted: false }) })).toBe(true);
  });
  it('hides on the Demo farm, on an empty farm, and when there is no warning', () => {
    expect(storageLineShown({ demo: true, hasRecords: true, pending: 0, warnings: risky })).toBe(false);
    expect(storageLineShown({ demo: false, hasRecords: false, pending: 0, warnings: risky })).toBe(false);
    expect(storageLineShown({ demo: false, hasRecords: true, pending: 0, warnings: storageWarnings({ ios: true, standalone: true, persisted: true }) })).toBe(false);
    expect(storageLineShown({ demo: false, hasRecords: true, pending: 0, warnings: storageWarnings({ ios: true, standalone: true, persisted: undefined }) })).toBe(false);
  });
});
