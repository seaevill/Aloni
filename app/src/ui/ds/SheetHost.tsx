import { useEffect } from 'preact/hooks';
import { t } from '../../i18n';
import { closeSheet, sheet } from '../nav';
import { sheetComponent, workerMayOpen } from '../sheets';
import { DetailSheet } from './DetailSheet';

/** Renders the sheet named in the address (mounted once in the owner's App and in the worker's screen). A kind nobody registered, or an id that no longer exists, says so with a reason: never a blank sheet. */
export function SheetHost({ forWorker = false }: { forWorker?: boolean }) {
  const s = sheet.value;
  const blocked = forWorker && !!s && !workerMayOpen(s.kind);      // an owner sheet typed into a worker's address: nothing opens, the address goes back to the worker's screen
  useEffect(() => { if (blocked) closeSheet(); }, [blocked]);
  if (!s || blocked) return null;
  const Component = sheetComponent(s.kind);
  if (Component) return <Component id={s.id} close={closeSheet} />;
  return (
    <DetailSheet heading={t('ui.sheet.notfound.head')} onClose={closeSheet} testid="sheet-notfound">
      <p class="ds-muted">{t('ui.sheet.notfound.body')}</p>
    </DetailSheet>
  );
}
