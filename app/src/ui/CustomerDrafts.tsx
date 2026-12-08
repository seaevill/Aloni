import { useEffect, useState } from 'preact/hooks';
import { db } from '../db';
import type { Row } from '../db/schema';
import { formatDate, t } from '../i18n';
import { formatCrates } from '../i18n/format';
import { CATALOG } from '../crops/catalog';
import type { KlouvesOrders } from '../orders/klouves';
import { addDrafts, claimDraft, confirmDraft, copyLastWeek, loadDrafts, sourceLines, undoConfirm, type ConfirmCtx, type OrderDraft } from '../orders/drafts';
import { SaveFailed } from './SaveFailed';
import { showUndo } from './Toast';
import { useSubmit } from './useSubmit';

// ar-6a «Αντιγραφή προηγούμενης εβδομάδας» on a customer's page (Παραγγελίες → Πελάτες). The copy makes DRAFTS («πρόχειρο») that live only on this phone; they are not orders until «Επιβεβαίωση». Owner only (the customer page is behind the owner's tab).
export interface DraftProps { customer: { id: string; name: string }; farm: string; server: boolean; today: string; orders: KlouvesOrders; map: Record<string, string>; orderRows: readonly Row[]; cropRows: readonly Row[]; onRefresh: () => Promise<void> }
const cropName = (slug: string): string => CATALOG.find((c) => c.slug === slug)?.el ?? slug;

export function CustomerDrafts(p: DraftProps) {
  const [all, setAll] = useState<OrderDraft[]>([]); const [none, setNone] = useState(false);
  const { busy, failed, submit: guard } = useSubmit(true);   // one tap at a time, and a refused write is said on the screen
  const refresh = async (): Promise<void> => { setAll(await loadDrafts(db, p.farm)); };
  useEffect(() => { void refresh(); }, [p.farm]);
  const mine = all.filter((d) => d.customerId === p.customer.id).sort((a, b) => a.day.localeCompare(b.day));
  const ctx = (d: OrderDraft): ConfirmCtx => ({ server: p.server, customerName: p.customer.name, cropName: cropName(d.slug), cropRows: p.cropRows, nowIso: new Date().toISOString() });
  const copy = (): Promise<void> => guard(async () => {
    const lines = sourceLines(p.orders, p.map, p.customer.id, p.server, p.orderRows, p.cropRows);
    const made = copyLastWeek(lines, p.customer.id, p.today, await loadDrafts(db, p.farm), lines, () => crypto.randomUUID());
    if (made.length > 0) await addDrafts(db, p.farm, made);
    setNone(made.length === 0 && mine.length === 0);
    await refresh();
  });
  const confirm = (d: OrderDraft): Promise<void> => guard(async () => {
    const r = await confirmDraft(db, p.farm, d.id, ctx(d));
    await refresh(); await p.onRefresh();
    if (r.ok) showUndo(t('ui.cust.saved'), async () => { await undoConfirm(db, p.farm, r, ctx(r.draft)); await refresh(); await p.onRefresh(); });
  });
  const discard = (d: OrderDraft): Promise<void> => guard(async () => { await claimDraft(db, p.farm, d.id); await refresh(); });
  return (
    <section data-testid="drafts">
      <button class="btn secondary" data-testid="draft-copy" disabled={busy} onClick={() => void copy()}>{t('ui.cust.copy')}</button>
      {none && mine.length === 0 && <p class="muted" data-testid="draft-copy-none">{t('ui.cust.copy.none')}</p>}
      <SaveFailed failed={failed} />
      {mine.length > 0 && <h2>{t('ui.cust.drafts')}</h2>}
      {mine.map((d) => (
        <div class="card" key={d.id} data-testid="draft">
          {t('ui.cust.line.status', { line: t('ui.cust.line', { day: formatDate(d.day), crop: cropName(d.slug), n: formatCrates(d.crates) }), status: t('ui.cust.draft') })}
          <div class="actions2">
            <button class="btn" data-testid="draft-confirm" disabled={busy} onClick={() => void confirm(d)}>{t('ui.cust.confirm')}</button>
            <button class="btn secondary" data-testid="draft-discard" disabled={busy} onClick={() => void discard(d)}>{t('ui.cust.cancel')}</button>
          </div>
        </div>
      ))}
    </section>
  );
}
