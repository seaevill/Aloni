import { signal } from '@preact/signals';
import { useEffect } from 'preact/hooks';
import { t } from '../i18n';
import { DetailSheet } from './ds/DetailSheet';
import { ListRow, IconTile } from './ds/Surfaces';
import { Icon } from './icons/Icon';

/** Whether the short add list is open. Shared so that another layout of Σήμερα (the ?today=b preview) opens the SAME list directly, without a parallel add flow; the «＋» in the title bar stays the one place that draws it. */
export const quickAddOpen = signal(false);

/** rk-1 (b): the «＋» lives in the sticky title bar of Σήμερα (the bar's `aside`), not floating over the page: it never covers a row, a button or a safety line, and it is one tap away at every scroll position. It only opens the list (the signal below); the list is drawn by `QuickAdd`, in the page, because a sheet inside the blurred bar would be fixed to the bar, not to the screen. */
export function QuickAddButton() {
  const open = quickAddOpen.value;
  return <button type="button" class="quick-btn" data-testid="quick-open" aria-label={t('ui.quick.open')} aria-haspopup="dialog" aria-expanded={open} onClick={() => { quickAddOpen.value = true; }}><Icon name="plus" /></button>;
}

/** The short list of the four things the owner adds most; each row is a 56 px target. */
export function QuickAdd({ onSpray, onHarvest, onObserve, onJob }: { onSpray: () => void; onHarvest: () => void; onObserve: () => void; onJob: () => void }) {
  const open = quickAddOpen.value; const setOpen = (v: boolean): void => { quickAddOpen.value = v; };
  useEffect(() => { quickAddOpen.value = false; return () => { quickAddOpen.value = false; }; }, []);   // a request made while no list was drawn never pops up later
  const go = (f: () => void) => () => { setOpen(false); f(); };
  if (!open) return null;
  return (
    <DetailSheet heading={t('ui.quick.title')} onClose={() => setOpen(false)} testid="quick-menu" history={false}>
      <ListRow testid="quick-spray" icon={<IconTile name="sprayer" />} heading={t('ui.quick.spray')} onClick={go(onSpray)} />
      <ListRow testid="quick-harvest" icon={<IconTile name="crate" />} heading={t('ui.quick.harvest')} onClick={go(onHarvest)} />
      <ListRow testid="quick-observe" icon={<IconTile name="camera" />} heading={t('ui.quick.observe')} onClick={go(onObserve)} />
      <ListRow testid="quick-job" icon={<IconTile name="calendar" />} heading={t('ui.quick.job')} onClick={go(onJob)} />
    </DetailSheet>
  );
}
