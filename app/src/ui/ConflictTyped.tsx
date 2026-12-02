import { useEffect, useState } from 'preact/hooks';
import { db } from '../db';
import type { OutboxRow } from '../db/schema';
import { RPC_PREFIX } from '../repo';
import { t } from '../i18n';
import { changedFields, showsKept, type TypedField } from '../sync/conflict-typed';

/**
 * ev-38: a refusal for conflict. The phone now shows the server's version of the record, so «it stays on the phone» would be false; what the person typed is shown here instead, read-only
 * (only the fields that differ from what the phone shows now, in the farmer's words), so the change can be made again. Nothing is editable and nothing is sent from here.
 * When there is nothing to show: an innocent op of a rolled-back group (its row IS still on the phone) keeps the old sentence; a real conflict on a field the list does not cover shows none (the refusal text says what to do).
 */
export function ConflictTyped({ op, testid, kept }: { op: OutboxRow; testid: string; kept: preact.ComponentChildren }) {
  const [fields, setFields] = useState<TypedField[] | undefined>(undefined);
  useEffect(() => {
    let live = true;
    const done = (now: unknown) => { if (live) setFields(changedFields(op.table, op.row, now)); };
    if (op.table.startsWith(RPC_PREFIX)) done(undefined);          // a queued server call has no table (and no row on the phone)
    else { try { void db.table(op.table).get(op.row_id).then(done, () => done(undefined)); } catch { done(undefined); } }
    return () => { live = false; };
  }, [op.op_id, op.table, op.row_id, op.row]);
  if (fields === undefined) return null;
  if (fields.length === 0) return showsKept(op.code, op.reason) ? <>{kept}</> : null;
  return (
    <section data-testid={testid} aria-label={t('rejected.typed.title')}>
      <strong>{t('rejected.typed.title')}</strong>
      <ul>{fields.map((f) => <li key={f.label} data-testid={`${testid}-line`}>{t('rejected.typed.line', { field: f.label, typed: f.typed, now: f.now })}</li>)}</ul>
    </section>
  );
}
