import { useEffect } from 'preact/hooks';
import { t } from '../../i18n';
import { closeSheet, sheet, workerSelf } from '../nav';
import { sheetComponent, workerSheetAccess } from '../sheets';
import { DetailSheet } from './DetailSheet';

/** Renders the sheet named in the address (mounted once in the owner's App and in the worker's screen). A kind nobody registered, or an id that no longer exists, says so with a reason: never a blank sheet. */
export function SheetHost({ forWorker = false }: { forWorker?: boolean }) {
  const s = sheet.value;
  const access = forWorker && s ? workerSheetAccess(s.kind, s.id, workerSelf.value) : 'allow';      // an owner sheet (or another person's bell) typed into a worker's address: nothing opens, the address goes back to her screen
  const blocked = access === 'deny';
  useEffect(() => { if (blocked) closeSheet(); }, [blocked]);
  if (!s || access !== 'allow') return null;
  const Component = sheetComponent(s.kind);
  if (Component) return <Component id={s.id} close={closeSheet} />;
  return (
    <DetailSheet heading={t('ui.sheet.notfound.head')} onClose={closeSheet} testid="sheet-notfound">
      <p class="ds-muted">{t('ui.sheet.notfound.body')}</p>
    </DetailSheet>
  );
}
