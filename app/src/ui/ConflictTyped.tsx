import { useEffect, useState } from 'preact/hooks';
import { db } from '../db';
import type { OutboxRow } from '../db/schema';
import { t } from '../i18n';
import { changedFields, type TypedField } from '../sync/conflict-typed';

/**
 * ev-38: a refusal for conflict. The phone now shows the server's version of the record, so «it stays on the phone» would be false; what the person typed is shown here instead, read-only
 * (only the fields that differ from what the phone shows now), so the change can be made again. Nothing is editable and nothing is sent from here.
 */
export function ConflictTyped({ op, testid }: { op: OutboxRow; testid: string }) {
  const [fields, setFields] = useState<TypedField[]>([]);
  useEffect(() => {
    let live = true;
    void db.table(op.table).get(op.row_id).then((now) => { if (live) setFields(changedFields(op.row, now)); }, () => { if (live) setFields(changedFields(op.row, undefined)); });
    return () => { live = false; };
  }, [op.op_id, op.table, op.row_id, op.row]);
  if (fields.length === 0) return null;
  return (
    <div data-testid={testid}>
      <strong>{t('rejected.typed.title')}</strong>
      <ul>{fields.map((f) => <li key={f.field} data-testid={`${testid}-line`}>{t('rejected.typed.line', { field: f.field, typed: f.typed, now: f.now })}</li>)}</ul>
    </div>
  );
}
