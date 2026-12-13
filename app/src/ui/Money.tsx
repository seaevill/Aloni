import { useEffect, useRef, useState } from 'preact/hooks';
import { activeFarm, db } from '../db';
import { formatDate, formatMonth, lang, t, type I18nKey } from '../i18n';
import { formatMoney } from '../i18n/format';
import { athensToday } from '../plantings/planting';
import { CATALOG } from '../crops/catalog';
import { farmCropSlugs, farmCropsFirst } from '../crops/farm-crops';
import { appendMoney, buildEntry, cancelled, categoriesOf, effective, cratesTimesPrice, historyOf, lastCratePrice, loadMoney, owedByCustomer, restoreOf, rootOf, settleOf, voidOf, MONTHS, yearSummary, yearsOf, type Category, type Direction, type MoneyEntry } from '../money/ledger';
import { downloadText } from '../backup/download';
import { DEMO_FARM_ID } from '../config';
import { moneyCsv, moneyLines } from '../money/export';
import { moneyPrintData } from '../money/print';
import { MoneyPrint } from './MoneyPrint';
import { BackBar } from './BackBar';
import { useSubmit } from './useSubmit';
import { SaveFailed } from './SaveFailed';
import { BigNum, Card, DetailSheet, ListRow, SheetActions, SheetFact } from './ds';
import { showUndo } from './Toast';
import { serverRecordsOn } from '../owner-records/mode';
import { loadCustomers, type Customer } from './Customers';
import { Icon } from './icons/Icon';

// Άλλα → «Ταμείο» (F1, docs/milestones/F1.md): the owner's own income/expense book, on THIS phone only. Not official bookkeeping (the screen says so).
// Rows are never edited or removed: «Διόρθωση» writes an amending row, «Ακύρωση» a void row, and «Αναίρεση» amends the void. Owner app only.
export const CAT_KEYS: Record<Category, I18nKey> = {
  sale: 'ui.money.cat.sale', subsidy: 'ui.money.cat.subsidy', vat_refund: 'ui.money.cat.vat_refund', other_in: 'ui.money.cat.other_in',
  seed: 'ui.money.cat.seed', fertiliser: 'ui.money.cat.fertiliser', ppp: 'ui.money.cat.ppp', labour: 'ui.money.cat.labour', fuel: 'ui.money.cat.fuel',
  water: 'ui.money.cat.water', power: 'ui.money.cat.power', repair: 'ui.money.cat.repair', rent: 'ui.money.cat.rent', packaging: 'ui.money.cat.packaging',
  transport: 'ui.money.cat.transport', equipment: 'ui.money.cat.equipment', fees: 'ui.money.cat.fees', other_out: 'ui.money.cat.other_out',
};
const signed = (e: MoneyEntry): string => (e.dir === 'in' ? formatMoney(e.cents) : formatMoney(-e.cents));
const cropName = (slug: string | undefined): string => { const c = CATALOG.find((x) => x.slug === slug); return c ? c[lang.value] : ''; };

type View = { kind: 'main' } | { kind: 'form'; dir: Direction; from?: MoneyEntry } | { kind: 'entry'; id: string };

export function Money({ onBack }: { onBack: () => void }) {
  const farm = activeFarm.value;
  const [tick, setTick] = useState(Date.now());
  useEffect(() => { const id = setInterval(() => setTick(Date.now()), 60_000); return () => clearInterval(id); }, []);   // the Athens midnight (31 Dec → 1 Jan) moves the year on by itself
  const today = athensToday(new Date(tick)) ?? '1970-01-01';
  const [rows, setRows] = useState<MoneyEntry[] | undefined>(undefined);
  const [picked, setYear] = useState<string | undefined>(undefined);   // only a year the person chose or saved into; otherwise the year follows the Athens date
  const year = picked ?? today.slice(0, 4);
  const [view, setView] = useState<View>({ kind: 'main' });
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [own, setOwn] = useState<ReadonlySet<string> | undefined>(undefined);   // ev-49: the crops this farm has a planting for; they lead the crop picker (order only). A read that fails leaves the old order
  const sheetGuard = useSubmit(true);     // hata-143d: settle / cancel in the entry sheet; a refused write says so and the sheet stays
  const restoreGuard = useSubmit(true);   // the same for «Αναίρεση» on a cancelled entry
  const reload = async () => setRows(await loadMoney(db, farm));
  useEffect(() => { void reload(); }, [farm]);
  useEffect(() => { void serverRecordsOn(db, farm).then((on) => loadCustomers(farm, on)).then(setCustomers, () => setCustomers([])); }, [farm]);   // a customer list that cannot be read only hides the names
  useEffect(() => { void farmCropSlugs(db, farm).then(setOwn, () => setOwn(new Set())); }, [farm]);
  const who = (id: string | undefined): string => customers.find((c) => c.id === id)?.name ?? '';
  if (rows === undefined || own === undefined) return null;
  const append = async (e: MoneyEntry) => { await appendMoney(db, farm, e); try { await reload(); } catch { setRows((r) => [...(r ?? []), e]); } };   // hata-143k: the row is stored; a refused RE-READ must not turn that into «failed» (a retry is a duplicate id). The screen shows what was stored: the rows it had plus this one
  if (view.kind === 'form') return <EntryForm dir={view.dir} from={view.from} today={today} customers={customers} rows={rows} own={own} onBack={() => setView({ kind: 'main' })} onSave={async (e) => { await append(e); setYear(e.day.slice(0, 4)); setView({ kind: 'main' }); }} />;
  const s = yearSummary(rows, year);
  const live = effective(rows).filter((e) => e.day.startsWith(`${year}-`));
  const months = s.months.map((m, i) => ({ m, ym: [year, MONTHS[i]].join('-') })).filter(({ m }) => m.inCents > 0 || m.outCents > 0).reverse();
  const gone = cancelled(rows).filter((e) => e.day.startsWith(`${year}-`));
  const open = view.kind === 'entry' ? effective(rows).find((e) => e.id === view.id) : undefined;
  const cancel = async (e: MoneyEntry) => {
    const v = voidOf(e, crypto.randomUUID(), new Date().toISOString());
    await append(v); setView({ kind: 'main' });
    const restoreId = crypto.randomUUID();   // one id per undo: a retry after a refused write can never add a second restore row (appendMoney refuses a duplicate id)
    showUndo(t('ui.money.cancelled'), () => append(restoreOf(v, restoreId, new Date().toISOString())));
  };
  const settle = async (e: MoneyEntry) => { await append(settleOf(e, crypto.randomUUID(), new Date().toISOString())); setView({ kind: 'main' }); };
  const owed = owedByCustomer(rows);
  const exportCsv = () => {
    const lines = moneyLines(rows, year, { dir: (d) => t(d === 'in' ? 'ui.money.dir.in' : 'ui.money.dir.out'), category: (c) => t(CAT_KEYS[c as Category]), crop: cropName });
    const head = [t('ui.money.date'), t('ui.money.dir'), t('ui.money.category'), t('ui.money.crop'), t('ui.money.col.amount'), t('ui.money.note'), t('ui.money.col.record')];
    downloadText(`aloni-${farm === DEMO_FARM_ID ? 'demo-' : ''}tameio-${year}.csv`, moneyCsv(t('ui.money.export.draft', { year }), head, lines), 'text/csv;charset=utf-8');
  };
  const printData = moneyPrintData(rows, year, { dir: (d) => t(d === 'in' ? 'ui.money.dir.in' : 'ui.money.dir.out', undefined, 'el'), category: (c) => t(CAT_KEYS[c as Category], undefined, 'el'), crop: (slug) => CATALOG.find((x) => x.slug === slug)?.el ?? '' }, t('ui.pdf.unknown', undefined, 'el'));
  return (
    <section class="money" data-testid="money">
      <BackBar onBack={onBack} testId="money-back" />
      <h1 tabIndex={-1}>{t('ui.money.title')}</h1>
      <p class="muted" role="note" data-testid="money-notbooks">{t('ui.money.notbooks')}</p>
      <div class="seg" role="group" aria-label={t('ui.money.year')}>
        {yearsOf(rows, today.slice(0, 4)).map((y) => <button key={y} aria-pressed={year === y} data-testid={`money-year-${y}`} onClick={() => setYear(y)}>{y}</button>)}
      </div>
      <Card testid="money-total">
        <BigNum value={formatMoney(s.netCents)} caption={t('ui.money.net', { year })} />
        <p data-testid="money-in">{t('ui.money.in.total', { v: formatMoney(s.inCents) })}</p>
        <p data-testid="money-out">{t('ui.money.out.total', { v: formatMoney(s.outCents) })}</p>
      </Card>
      <div>
        <button class="btn" data-testid="money-add-in" onClick={() => setView({ kind: 'form', dir: 'in' })}><span class="btn-ico" aria-hidden="true"><Icon name="plus" size="var(--icon-sm)" /></span>{t('ui.money.add.in')}</button>
        <button class="btn secondary" data-testid="money-add-out" onClick={() => setView({ kind: 'form', dir: 'out' })}><span class="btn-ico" aria-hidden="true"><Icon name="plus" size="var(--icon-sm)" /></span>{t('ui.money.add.out')}</button>
      </div>
      {owed.byCustomer.length > 0 && (
        <Card testid="money-owed">
          <h2>{t('ui.money.owed.title')}</h2>
          <BigNum value={formatMoney(owed.totalCents)} caption={t('ui.money.owed.total')} />
          {owed.byCustomer.map((o) => <ListRow key={o.customer} testid="money-owed-line" heading={who(o.customer) || t('ui.money.owed.unknown')} meta={`${formatMoney(o.cents)} · ${t('ui.money.owed.count', { n: String(o.count) })}`} />)}
        </Card>
      )}
      {live.length === 0 && <p class="muted" data-testid="money-none">{t('ui.money.none')}</p>}
      {live.length > 0 && <>
        <h2>{t('ui.money.months')}</h2>
        {months.map(({ m, ym }) => <ListRow key={ym} testid="money-month" heading={formatMonth(ym)} meta={t('ui.money.month.line', { in: formatMoney(m.inCents), out: formatMoney(m.outCents), net: formatMoney(m.netCents) })} />)}
        <h2>{t('ui.money.cats')}</h2>
        {s.byCategory.map((c) => <ListRow key={`${c.dir}:${c.category}`} testid="money-cat" heading={t(CAT_KEYS[c.category])} meta={formatMoney(c.dir === 'in' ? c.cents : -c.cents)} />)}
        <h2>{t('ui.money.entries')}</h2>
        {live.map((e) => <ListRow key={e.id} testid="money-entry" heading={`${signed(e)} · ${t(CAT_KEYS[e.category])}`} meta={[formatDate(e.day), e.owed ? t('ui.money.owed.badge') : '', who(e.customer), cropName(e.crop), e.note].filter((x) => x !== '').join(' · ')} onClick={() => setView({ kind: 'entry', id: e.id })} />)}
        {gone.length > 0 && (
          <details class="fold" data-testid="money-cancelled">
            <summary>{t('ui.money.cancelled.list', { n: String(gone.length) })}</summary>
            {gone.map((e) => (
              <div key={e.id}>
                <ListRow testid="money-cancelled-entry" heading={`${signed(e)} · ${t(CAT_KEYS[e.category])}`} meta={formatDate(e.day)} />
                <button class="btn secondary" data-testid="money-restore" disabled={restoreGuard.busy} onClick={() => void restoreGuard.submit(() => append(restoreOf(e, crypto.randomUUID(), new Date().toISOString())))}>{t('toast.undo')}</button>
              </div>
            ))}
            <SaveFailed failed={restoreGuard.failed} />
          </details>
        )}
      </>}
      {live.length > 0 && <button class="btn secondary" data-testid="money-export" onClick={exportCsv}>{t('ui.money.export')}</button>}
      {live.length > 0 && <button class="btn secondary" data-testid="money-print" onClick={() => window.print()}>{t('register.print')}</button>}
      {live.length > 0 && <MoneyPrint data={printData} year={year} demo={farm === DEMO_FARM_ID} />}
      <p class="muted" data-testid="money-local">{t('ui.money.local')}</p>
      {open && <DetailSheet heading={signed(open)} testid="money-sheet" onClose={() => setView({ kind: 'main' })}>
        <SheetFact name={t('ui.money.category')} value={t(CAT_KEYS[open.category])} />
        <SheetFact name={t('ui.money.date')} value={formatDate(open.day)} />
        {open.crop !== undefined && <SheetFact name={t('ui.money.crop')} value={cropName(open.crop)} />}
        {open.customer !== undefined && <SheetFact name={t('ui.money.customer')} value={who(open.customer) || t('ui.money.owed.unknown')} />}
        {open.crates !== undefined && <SheetFact name={t('ui.money.crates')} value={String(open.crates)} />}
        {open.owed === true && <SheetFact name={t('ui.money.owed.badge')} value={signed(open)} />}
        {open.note !== '' && <SheetFact name={t('ui.money.note')} value={open.note} />}
        {historyOf(rows, rootOf(rows, open)).length > 1 && <>
          <h3>{t('ui.money.history')}</h3>
          {historyOf(rows, rootOf(rows, open)).map((h) => <HistoryLine key={h.id} h={h} />)}
        </>}
        <SaveFailed failed={sheetGuard.failed} />
        {open.owed === true && <button class="btn" data-testid="money-settle" disabled={sheetGuard.busy} onClick={() => void sheetGuard.submit(() => settle(open))}>{t('ui.money.settle')}</button>}
        <button class={open.owed === true ? 'btn secondary' : 'btn'} data-testid="money-correct" onClick={() => setView({ kind: 'form', dir: open.dir, from: open })}>{t('ui.money.correct')}</button>
        <button class="btn danger" data-testid="money-cancel" disabled={sheetGuard.busy} onClick={() => void sheetGuard.submit(() => cancel(open))}>{t('ui.money.cancel')}</button>
      </DetailSheet>}
    </section>
  );
}

function HistoryLine({ h }: { h: MoneyEntry }) {
  const key: I18nKey = h.void ? 'ui.money.history.void' : 'ui.money.history.line';
  return <p class="muted" data-testid="money-history-line">{t(key, { v: signed(h), day: formatDate(h.day) })}</p>;
}

function EntryForm({ dir, from, today, customers, rows, own, onBack, onSave }: { dir: Direction; from?: MoneyEntry; today: string; customers: Customer[]; rows: MoneyEntry[]; own: ReadonlySet<string>; onBack: () => void; onSave: (e: MoneyEntry) => Promise<void> }) {
  const [amount, setAmount] = useState(from ? formatMoney(from.cents, { group: false }).replace(/\s€$/, '') : '');
  const [category, setCategory] = useState<string>(from ? from.category : '');
  const [day, setDay] = useState(from ? from.day : today);
  const [crop, setCrop] = useState(from?.crop !== undefined ? from.crop : '');
  const [note, setNote] = useState(from ? from.note : '');
  const [customer, setCustomer] = useState(from?.customer ?? '');
  const [owed, setOwed] = useState(from?.owed === true);
  const [crates, setCrates] = useState(from?.crates !== undefined ? String(from.crates) : '');
  const [err, setErr] = useState<'amount' | 'day' | 'category' | 'customer' | 'crates' | undefined>(undefined);
  const count = /^[1-9]\d{0,3}$/.test(crates.trim()) ? parseFloat(crates.trim()) : 0;
  const last = dir === 'in' && category === 'sale' && customer !== '' && crop !== '' ? lastCratePrice(rows, customer, crop) : undefined;   // a SUGGESTION only: the amount changes when the owner taps «Χρήση», and he still saves it himself
  const suggested = last !== undefined ? cratesTimesPrice(last.cents, count) : undefined;
  const head: I18nKey = from ? 'ui.money.correct' : dir === 'in' ? 'ui.money.add.in' : 'ui.money.add.out';
  const entryId = useRef(crypto.randomUUID()).current;       // ONE id per form: a second tap can never write a second row
  const guard = useSubmit(true);        // hata-143d: a refused save keeps the form and everything typed, and says so
  const submit = () => guard.submit(async () => {
    const r = buildEntry({ day, dir, category, amount, crop, note, customer, crates, owed: owed && dir === 'in' && category === 'sale' }, entryId, new Date().toISOString(), from?.id);
    if (!r.ok) { setErr(r.reason); return; }
    await onSave(r.entry);
  });
  return (
    <section data-testid="money-form">
      <BackBar onBack={onBack} testId="money-form-back" />
      <h1 tabIndex={-1}>{t(head)}</h1>
      <label class="field">{t('ui.money.amount')}<input class="input" inputMode="decimal" value={amount} autoComplete="off" data-testid="money-amount" onInput={(e) => setAmount((e.target as HTMLInputElement).value)} /></label>
      {err === 'amount' && <p class="msg error" role="alert" data-testid="money-error">{t('ui.money.err.amount')}</p>}
      <h2>{t('ui.money.category')}</h2>
      <div class="chips" role="group" aria-label={t('ui.money.category')}>
        {categoriesOf(dir).map((c) => <button key={c} type="button" class="tag-btn" aria-pressed={category === c} data-testid={`money-cat-${c}`} onClick={() => setCategory(c)}>{t(CAT_KEYS[c])}</button>)}
      </div>
      {err === 'category' && <p class="msg error" role="alert" data-testid="money-error">{t('ui.money.err.category')}</p>}
      <label class="field">{t('ui.money.date')}<input class="input" type="date" value={day} data-testid="money-day" onInput={(e) => setDay((e.target as HTMLInputElement).value)} /></label>
      {err === 'day' && <p class="msg error" role="alert" data-testid="money-error">{t('ui.money.err.day')}</p>}
      <h2>{t('ui.money.crop.optional')}</h2>
      <div class="chips" role="group" aria-label={t('ui.money.crop')}>
        {farmCropsFirst(CATALOG, own).map((c) => <button key={c.slug} type="button" class="tag-btn" aria-pressed={crop === c.slug} data-testid={`money-crop-${c.slug}`} onClick={() => setCrop(crop === c.slug ? '' : c.slug)}>{c[lang.value]}</button>)}
      </div>
      {dir === 'in' && category === 'sale' && <>
        <h2>{t('ui.money.customer.optional')}</h2>
        {customers.length === 0 && <p class="muted" data-testid="money-no-customers">{t('ui.money.customer.none')}</p>}
        <div class="chips" role="group" aria-label={t('ui.money.customer')}>
          {customers.map((c) => <button key={c.id} type="button" class="tag-btn" aria-pressed={customer === c.id} data-testid="money-customer" onClick={() => { setCustomer(customer === c.id ? '' : c.id); if (customer === c.id) setOwed(false); }}>{c.name}</button>)}
        </div>
        <button type="button" class="tag-btn" aria-pressed={owed} data-testid="money-owed-toggle" onClick={() => setOwed(!owed)}>{t('ui.money.owed.toggle')}</button>
        {err === 'customer' && <p class="msg error" role="alert" data-testid="money-error">{t('ui.money.err.customer')}</p>}
        <label class="field">{t('ui.money.crates')}<input class="input" inputMode="numeric" value={crates} autoComplete="off" data-testid="money-crates" onInput={(e) => setCrates((e.target as HTMLInputElement).value)} /></label>
        {err === 'crates' && <p class="msg error" role="alert" data-testid="money-error">{t('ui.money.err.crates')}</p>}
        {last !== undefined && <>
          <p data-testid="money-lastprice">{t('ui.money.lastprice', { v: formatMoney(last.cents), day: formatDate(last.day) })}</p>
          <button type="button" class="btn secondary" data-testid="money-use-price" disabled={suggested === undefined} onClick={() => { if (suggested !== undefined) setAmount(formatMoney(suggested, { group: false }).replace(/\s€$/, '')); }}>{t('ui.money.lastprice.use')}</button>
        </>}
      </>}
      <label class="field">{t('ui.money.note')}<input class="input" value={note} maxLength={80} autoComplete="off" data-testid="money-note" onInput={(e) => setNote((e.target as HTMLInputElement).value)} /></label>
      <p class="muted">{t('ui.money.note.hint')}</p>
      <SaveFailed failed={guard.failed} />
      <SheetActions><button class="btn" data-testid="money-save" disabled={guard.busy} onClick={() => void submit()}>{t('ui.money.save')}</button></SheetActions>
    </section>
  );
}
