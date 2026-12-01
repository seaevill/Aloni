import { afterEach, describe, expect, it } from 'vitest';
import { ensureAllLangs, lang } from '../../src/i18n';
import { doneRecords, type DoneRecord } from '../../src/summary/today';
import { skippedToday, whatHappened, type WhatHappenedInput } from '../../src/summary/what-happened';
await ensureAllLangs();
afterEach(() => { lang.value = 'el'; });

// dl-1 (3/10), docs/i18n/VOICE.md §3 P1-P5: «Τι έγινε σήμερα» is built ONLY from today's records. A missing value is said once and never guessed; «not written» is never 0.
const NAMES: Record<string, string> = { c1: 'Σπανάκι', c2: 'Ρόκα', p1: 'Μεγάλος Κάμπος', p2: 'Λάκκα', p3: 'Πευκάκια' };
const rec = (o: Partial<DoneRecord> & { id: string }): DoneRecord => ({ kind: 'harvest', at: '2026-12-01T08:00:00Z', cropId: 'c1', parcelId: 'p1', worker: '', product: '', productId: '', crates: '1', destination: undefined, ...o });
const run = (records: DoneRecord[], more: Partial<WhatHappenedInput> = {}) => whatHappened({ records, name: (id) => NAMES[id] ?? '', skipped: [], lateDays: [], lastCutDay: undefined, ...more });
const said = (records: DoneRecord[], more: Partial<WhatHappenedInput> = {}) => Object.fromEntries(run(records, more).sentences.map((s) => [s.id, s.text]));

const P1 = [rec({ id: 'a', crates: '2', destination: 'store' }), rec({ id: 'b', cropId: 'c2', parcelId: 'p2', crates: '4', destination: 'dispatch' })];

describe('P1 everything known', () => {
  it('el: the total with crop and field, then where the crates went', () => {
    expect(said(P1)).toEqual({
      cut: 'Σήμερα κόπηκαν 6 κλούβες: 2 κλούβες Σπανάκι από το χωράφι Μεγάλος Κάμπος και 4 κλούβες Ρόκα από το χωράφι Λάκκα.',
      store: 'Στην αποθήκη μπήκαν 2 κλούβες.', dispatch: 'Απευθείας φορτώθηκαν 4 κλούβες.', 'cutby-none': 'Για 2 κοπές δεν γράφτηκε ποιος τις έκανε.',
    });
  });
  it('tr and en say the same', () => {
    lang.value = 'tr';
    expect(said(P1)).toEqual({ cut: 'Bugün 6 kasa kesildi: Μεγάλος Κάμπος adlı tarladan 2 kasa Σπανάκι ve Λάκκα adlı tarladan 4 kasa Ρόκα.', store: 'Depoya 2 kasa girdi.', dispatch: '4 kasa doğrudan yüklendi.', 'cutby-none': '2 kesimde kimin yaptığı yazılmamış.' });
    lang.value = 'en';
    expect(said(P1).cut).toBe('Today 6 crates were cut: 2 crates of Σπανάκι from the field Μεγάλος Κάμπος and 4 crates of Ρόκα from the field Λάκκα.');
  });
  it('tr: the verb needs no gender; en: the crop comes with its unit', () => {
    const two = [rec({ id: 's1', kind: 'spray', parcelId: 'p3', worker: 'Νίκος', product: 'Δείγμα Α', crates: undefined })];
    lang.value = 'tr'; expect(said(two).done).toBe('Bugün 1 iş yapıldı: Νίκος Πευκάκια adlı tarlada «Δείγμα Α» ile ilaçlama yaptı.');
    lang.value = 'en'; expect(said([rec({ id: 'a', crates: '1', cropId: 'c1' }), rec({ id: 'b', crates: '2', cropId: 'c2' })]).cut).toBe('Today 3 crates were cut: 1 crate of Σπανάκι from the field Μεγάλος Κάμπος and 2 crates of Ρόκα from the field Μεγάλος Κάμπος.');
  });
  it('one crate uses the singular form, and one crop in one field has no list', () => {
    expect(said([rec({ id: 'a', crates: '1', destination: 'store' })])).toEqual({ cut: 'Σήμερα κόπηκε 1 κλούβα Σπανάκι από το χωράφι Μεγάλος Κάμπος.', store: 'Στην αποθήκη μπήκε 1 κλούβα.', 'cutby-none': 'Για 1 κοπή δεν γράφτηκε ποιος την έκανε.' });
  });
  it('two harvests of the same crop and field are one item, summed as typed (whole crates)', () => {
    expect(said([rec({ id: 'a', crates: '2' }), rec({ id: 'b', crates: '3' })]).cut).toBe('Σήμερα κόπηκαν 5 κλούβες Σπανάκι από το χωράφι Μεγάλος Κάμπος.');
  });
});

describe('P2 who cut', () => {
  it('names who cut what and where; a harvest with no worker is counted, never guessed', () => {
    const s = said([rec({ id: 'a', crates: '3', cropId: 'c2', parcelId: 'p3', worker: 'Νίκος' }), rec({ id: 'b', crates: '2', worker: 'Ελένη' }), rec({ id: 'c', crates: '1' })]);
    expect(s.cutby).toBe('Ποιος έκοψε: Νίκος, 3 κλούβες Ρόκα στο χωράφι Πευκάκια · Ελένη, 2 κλούβες Σπανάκι στο χωράφι Μεγάλος Κάμπος.');
    expect(s['cutby-none']).toBe('Για 1 κοπή δεν γράφτηκε ποιος την έκανε.');
    lang.value = 'tr';
    expect(said([rec({ id: 'a', crates: '3', cropId: 'c2', parcelId: 'p3', worker: 'Νίκος' })]).cutby).toBe('Kimin kestiği: Νίκος: Πευκάκια adlı tarlada 3 kasa Ρόκα.');
  });
});

describe('P3 missing data is said once and never guessed', () => {
  const rows = [rec({ id: 'a', cropId: 'c2', parcelId: 'p2', crates: '3', destination: 'store' }), rec({ id: 'b', cropId: 'c2', parcelId: 'p2', crates: '2' }), rec({ id: 'c', cropId: 'c2', parcelId: 'p2', crates: undefined, destination: 'store' })];
  it('el: no destination = «we do not know where they went»; an unreadable number is not added and not 0', () => {
    const s = said(rows);
    expect(s.cut).toBe('Σήμερα κόπηκαν 5 κλούβες Ρόκα από το χωράφι Λάκκα.');
    expect(s.store).toBe('Στην αποθήκη μπήκαν 3 κλούβες.');
    expect(s['dest-unknown']).toBe('Για 1 συγκομιδή (2 κλούβες) δεν γράφτηκε προορισμός, οπότε δεν ξέρουμε πού πήγαν οι κλούβες.');
    expect(s['bad-crates']).toBe('1 καταγραφή έχει αριθμό που δεν διαβάζεται· δεν την προσθέσαμε.');
    expect(s.dispatch).toBeUndefined();
  });
  it('tr', () => {
    lang.value = 'tr';
    const s = said(rows);
    expect(s['dest-unknown']).toBe('1 hasat kaydında (2 kasa) gideceği yer yazılmamış; nereye gittiğini bilmiyoruz.');
    expect(s['bad-crates']).toBe('1 kayıtta sayı okunamıyor; toplama eklemedik.');
  });
  it('escape attempt: a harvest with no destination never lands in the store or the dispatch sentence', () => {
    const s = said([rec({ id: 'a', crates: '4' })]);
    expect(s.store).toBeUndefined(); expect(s.dispatch).toBeUndefined();
    expect(s['dest-unknown']).toBe('Για 1 συγκομιδή (4 κλούβες) δεν γράφτηκε προορισμός, οπότε δεν ξέρουμε πού πήγαν οι κλούβες.');
  });
  it('only unreadable numbers: no total at all (not «0 crates»), just the unreadable sentence', () => {
    const s = said([rec({ id: 'a', crates: undefined, destination: 'store' })]);
    expect(s.cut).toBeUndefined(); expect(s.store).toBeUndefined();
    expect(Object.values(s).join(' ')).not.toMatch(/(^|\s)0\s/);
  });
});

describe('the date sentence', () => {
  it('Σάββατο is neuter: «από το Σάβ 28 Νοε»; tr has a verb-free but complete phrase with «günü»', () => {
    expect(said([], { lastCutDay: '2026-11-28' }).lastcut).toBe('Η τελευταία κοπή που έχετε γράψει είναι από το Σάβ\u00A028\u00A0Νοε.');
    lang.value = 'tr'; expect(said([], { lastCutDay: '2026-11-30' }).lastcut).toBe('Yazdığınız son kesim 30\u00A0Kas\u00A0Pzt günü.');
  });
});

describe('real records: a crate count that is not a whole number is «unreadable», never summed', () => {
  it.each(['1,5', '½', '1.5', 'δύο'])('crates_str «%s» goes to the unreadable sentence and adds nothing', (typed) => {
    const day = '2026-12-01';
    const harvests = [{ id: 'h1', harvested_at: `${day}T08:00:00Z`, crates_str: typed, destination: 'store', planting_id: 'pl' }, { id: 'h2', harvested_at: `${day}T09:00:00Z`, crates_str: '2', destination: 'store', planting_id: 'pl' }] as never;
    const records = doneRecords(day, [], harvests, [], [], [{ id: 'pl', crop_id: 'c1', parcel_id: 'p1' }] as never, () => '', () => '');
    const s = said(records);
    expect(s['bad-crates']).toBe('1 καταγραφή έχει αριθμό που δεν διαβάζεται· δεν την προσθέσαμε.');
    expect(s.cut).toBe('Σήμερα κόπηκαν 2 κλούβες Σπανάκι από το χωράφι Μεγάλος Κάμπος.');
  });
});

describe('Greek «τη» / «την» before the date', () => {
  it.each([['2026-11-30', 'τη Δευ'], ['2026-11-19', 'την Πέμ'], ['2026-11-24', 'την Τρί'], ['2026-11-22', 'την Κυρ'], ['2026-11-28', 'το Σάβ'], ['2026-11-25', 'την Τετ'], ['2026-11-27', 'την Παρ']])('%s → από %s', (day, want) => {
    expect(said([], { lastCutDay: day }).lastcut).toContain(`από ${want}\u00A0`);
  });
});

describe('P4 nothing cut today', () => {
  it('says it does not know if nothing was cut or just not written, and when the last cut was written; recorded is false on an empty day', () => {
    expect(run([], { lastCutDay: '2026-11-30' })).toEqual({ recorded: false, sentences: [
      { id: 'nocut', text: 'Σήμερα δεν έχει γραφτεί καμία κοπή. Δεν ξέρουμε αν δεν κόπηκε τίποτα ή αν απλώς δεν το γράψατε.' },
      { id: 'lastcut', text: 'Η τελευταία κοπή που έχετε γράψει είναι από τη Δευ\u00A030\u00A0Νοε.' } ] });
    expect(run([]).sentences.map((s) => s.id)).toEqual(['nocut']);
    lang.value = 'tr';
    expect(said([], { lastCutDay: '2026-11-30' }).nocut).toBe('Bugün hiç kesim yazılmadı. Hiçbir şey kesilmediğini mi, yoksa yazılmadığını mı bilmiyoruz.');
  });
});

describe('P5 jobs and sprays', () => {
  const sprays = [rec({ id: 's1', kind: 'spray', parcelId: 'p3', worker: 'Νίκος', product: 'Δείγμα Α', crates: undefined }), rec({ id: 's2', kind: 'spray', parcelId: 'p1', worker: 'Ελένη', product: 'Δείγμα Β', crates: undefined })];
  it('el: who sprayed which field with the product as stored; a skipped job with the worker\'s reason; late jobs as a count with the days', () => {
    const s = said(sprays, { skipped: [{ parcelId: 'p2', reason: 'wind' }], lateDays: [2] });
    expect(s.done).toBe('Σήμερα έγιναν 2 δουλειές: Ψεκασμός στο χωράφι Πευκάκια με «Δείγμα Α» (Νίκος) · Ψεκασμός στο χωράφι Μεγάλος Κάμπος με «Δείγμα Β» (Ελένη).');
    expect(s['skip-0']).toBe('Μία δουλειά στο χωράφι Λάκκα δεν έγινε: ο εργάτης σημείωσε «Άνεμος».');
    expect(s.late).toBe('Καθυστερεί 1 δουλειά (2 ημέρες).');
    expect(s.nocut).toBeDefined();
  });
  it('tr', () => {
    lang.value = 'tr';
    const s = said(sprays, { skipped: [{ parcelId: 'p2', reason: 'wind' }], lateDays: [2, 5] });
    expect(s['skip-0']).toBe('Λάκκα adlı tarlada bir iş yapılmadı: işçi «Rüzgâr» yazdı.');
    expect(s.late).toBe('2 iş gecikmiş.');
  });
  it('a skipped job with no reason or no field says so; nothing is invented', () => {
    expect(said([], { skipped: [{ parcelId: '', reason: undefined }] })['skip-0']).toBe('Μία δουλειά σε χωράφι που δεν γράφτηκε δεν έγινε: δεν γράφτηκε λόγος.');
    expect(said([rec({ id: 's', kind: 'spray', parcelId: '', worker: '', product: 'Δείγμα Α', crates: undefined })]).done).toBe('Σήμερα έγινε 1 δουλειά: Ψεκασμός σε χωράφι που δεν γράφτηκε με «Δείγμα Α» (άγνωστος εργάτης).');
  });
  it('no dose, no waiting date, no verdict anywhere in the sentences', () => {
    for (const l of ['el', 'tr', 'en'] as const) {
      lang.value = l;
      const all = run([...P1, ...sprays], { skipped: [{ parcelId: 'p2', reason: 'rain' }], lateDays: [1], lastCutDay: '2026-11-30' }).sentences.map((s) => s.text).join(' ');
      expect(all, l).not.toMatch(/ασφαλ|safe|güvenli|ώριμ|ripe|olgun|hazır|ready|έτοιμ|\bdose\b|δόση|doz/i);
    }
  });
});

describe('skippedToday', () => {
  it('maps jobs closed with «not done» to their field and reason as stored', () => {
    const jobs = [{ id: 'j1', skip_reason: 'wind' }, { id: 'j2' }] as never;
    const links = [{ job_id: 'j1', planting_id: 'pl1' }] as never; const plantings = [{ id: 'pl1', parcel_id: 'p2' }] as never;
    expect(skippedToday(jobs, links, plantings)).toEqual([{ parcelId: 'p2', reason: 'wind' }, { parcelId: '', reason: undefined }]);
  });
});
