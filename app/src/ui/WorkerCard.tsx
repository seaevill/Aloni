import { useEffect, useState } from 'preact/hooks';
import { useRead } from './useRead';
import { ErrorState } from './states';
import { activeFarm, db } from '../db';
import { t } from '../i18n';
import { put, putLocal } from '../repo';
import { serverRecordsOn } from '../owner-records/mode';
import { moveLocalOwnerRecords } from '../owner-records/migrate';
import { buildWorkerCard } from '../owner-records/records';
import { DetailSheet, SheetActions } from './ds';
import { nameOf } from './screens';
import { registerSheet, type SheetProps } from './sheets';
import { useRows } from './useRows';
import { useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';

// Εργάτες → a name opens the worker's card: name, surname, phone. NO birth date (Bora's decision, 2026-11-21). Owner only (the worker screens have no way to open it), kept on this phone per farm; the server table is the owner-only one of 0037.
interface Card { surname: string; phone: string }
const key = (farm: string, id: string): string => `worker_card:${farm}:${id}`;

function WorkerCardSheet({ id, close }: SheetProps) {
  const workers = useRows('workers');
  const farm = activeFarm.value;
  const [card, setCard] = useState<Card | undefined>(undefined);
  const [saved, setSaved] = useState(false);
  const [server, setServer] = useState(false);
  const cards = useRows('worker_cards');
  const { busy, failed, submit } = useSubmit(true);   // hata-143i: before the early returns below (hooks keep their order)
  const read = useRead(async () => {   // hata-149 part 4: a refused read used to be an unseen rejection and a sheet that never drew; now it says so (no fields, no Save)
    const on = await serverRecordsOn(db, farm); setServer(on);
    if (on) await moveLocalOwnerRecords(db, farm);                       // once: the card typed on this phone goes to the server table
    if (!on) setCard(((await db.settings.get(key(farm, id)))?.value as Card | undefined) ?? { surname: '', phone: '' });
  }, [farm, id]);
  const serverCard = (cards.rows ?? []).find((c) => c.worker_id === id && !c.deleted_at);
  useEffect(() => { if (server && cards.rows) setCard({ surname: String(serverCard?.surname ?? ''), phone: String(serverCard?.phone ?? '') }); }, [server, cards.rows, id]);
  const worker = (workers.rows ?? []).find((w) => w.id === id);
  if (!workers.rows || (!card && !read.failed)) return null;
  if (!worker) return <DetailSheet heading={t('ui.sheet.notfound.head')} onClose={close} testid="sheet-notfound"><p class="ds-muted">{t('ui.sheet.notfound.body')}</p></DetailSheet>;
  if (!card) return <DetailSheet heading={nameOf(worker)} onClose={close} testid="worker-card"><div data-testid="wcard-unread"><ErrorState onRetry={read.retry} /></div></DetailSheet>;
  const ro = !read.loaded;   // hata-149b: on the server path the stored card is already drawn from the rows while the read is still going or has failed: it stays drawn (read-only, no Save) instead of vanishing with the focus; the band sits above it
  const save = async () => {
    setSaved(false);
    if (server) {
      const now = new Date().toISOString();
      if (serverCard) await put(db, 'worker_cards', { ...serverCard, surname: card.surname.trim() === '' ? null : card.surname.trim(), phone: card.phone.trim() === '' ? null : card.phone.trim(), updated_at: now }, 'update');
      else { const r = buildWorkerCard({ workerId: id, surname: card.surname, phone: card.phone }, farm, now, crypto.randomUUID()); if (r.ok) await put(db, 'worker_cards', r.row, 'insert'); }
    } else await putLocal(db, key(farm, id), { surname: card.surname.trim(), phone: card.phone.trim() });
    setSaved(true);
  };
  return (
    <DetailSheet heading={nameOf(worker)} onClose={close} testid="worker-card">
      {read.failed && <div data-testid="wcard-unread"><ErrorState onRetry={read.retry} /></div>}
      <label class="field">{t('ui.wcard.surname')}<input class="input" value={card.surname} readOnly={ro} autoComplete="off" data-testid="wcard-surname" onInput={(e) => { setSaved(false); setCard({ ...card, surname: (e.target as HTMLInputElement).value }); }} /></label>
      <label class="field">{t('ui.wcard.phone')}<input class="input" type="tel" value={card.phone} readOnly={ro} autoComplete="off" data-testid="wcard-phone" onInput={(e) => { setSaved(false); setCard({ ...card, phone: (e.target as HTMLInputElement).value }); }} /></label>
      {!ro && <SheetActions><button class="btn" data-testid="wcard-save" disabled={busy} onClick={() => void submit(save)}>{t('ui.wcard.save')}</button></SheetActions>}
      <SaveFailed failed={failed} />
      {saved && <p class="msg" role="status" data-testid="wcard-saved">{t('ui.wcard.saved')}</p>}
      {!server && <p class="muted">{t('ui.wcard.local')}</p>}
    </DetailSheet>
  );
}
registerSheet('worker', WorkerCardSheet);
