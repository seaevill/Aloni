import { EMPTY_ARTS } from './index';
import { BigNum, Card, CropIcon, Mark, Wordmark, Chip, HeroCard, IconTile, List, ListRow, Row, PageHead, SectionHead, StatTile, Tag, TONES, WeatherStrip, WeekBars, type Tone, type WeatherDay, type WeekBar } from './index';
import { Icon } from '../icons/Icon';
import { CATALOG } from '../../crops/catalog';
import { EmptyState } from '../states';
import { useState } from 'preact/hooks';
import { CheckDraw } from './CheckDraw';
import { DetailSheet, SheetActions, SheetFact } from './DetailSheet';

// Every design-system component with fixed sample texts (Greek, Demo data only: nothing here is a record). Used for screenshots and for the gallery e2e. Reached by `?ds-gallery` in a build with VITE_DS_GALLERY=true.
const SAMPLE: Record<Tone, string> = {
  hold: 'Αναμονή λήγει Δευ 23 Νοε', blocked: 'ΑΠΟΚΛΕΙΣΜΕΝΟ', warn: 'Κοπή από Πέμ 3 Δεκ', unsigned: 'Χωρίς υπογραφή γεωπόνου',
  frost: 'Παγετός απόψε', ready: 'Χωρίς αναμονή', unknown: 'Αναμονή: άγνωστο', info: 'Πληροφοριακό',
};
const TAGS = ['FRAC 28', 'Λίπασμα', 'Μυκητοκτόνο'];
const TITLE = 'ds gallery (Demo)';
const PILL = 'Σήμερα';
const PILL2 = 'Φυτά';
const SUB = 'Επίδειξη – φανταστικά στοιχεία';
const ROWS: Array<[string, string]> = [['Σπανάκι', '2 φυτεύσεις · 1 στρ.'], ['Ρόκα', '1 φύτευση · 0,6 στρ.'], ['Μαρούλι', '3 φυτεύσεις · 2 στρ.']];
const WEEKS: WeekBar[] = [
  { name: 'Εβδ. 47', orders: 100, eligible: 80, unknown: 20 }, { name: 'Εβδ. 48', orders: 60, eligible: 80, unknown: null }, { name: 'Εβδ. 49', orders: null, eligible: null, unknown: 40 }, { name: 'Εβδ. 50', orders: 80, eligible: 80, unknown: null },
];
const DAYS: WeatherDay[] = [{ name: 'Δευ', tmax: '18°', tmin: '9°', rain: '0 mm', wind: '12 km/h' }, { name: 'Τρί' }, { name: 'Τετ', tmax: '17°', tmin: '8°' }];
const CAP = ['Για κοπή σήμερα', 'Κλούβες που κόπηκαν, 7 ημέρες', 'Παραγγελίες εβδ.'];
const EMPTY_HEAD = 'Δεν υπάρχει τίποτα ακόμα';
const EMPTY_BODY = 'Μια πρόταση που λέει τι να κάνετε.';
const EMPTY_ACTION = 'Η μία ενέργεια';
const noop = (): void => undefined;
const MOTION_BTN = 'Έγινε';
const MOTION_NUM = '13';
const SHEET_BTN = 'Άνοιγμα σελίδας';
const SHEET_HEAD = 'Σπανάκι';
const FORM_BTN = 'Form sheet (Demo)';
const FORM_FIELD = 'Field';
const FORM_SAVE = 'Save';
const FORM_NOTE = 'Note after the bar (Demo)';
const SHEET_NAME = 'Σήμερα κόπηκαν';
const SHEET_WHY = 'άγνωστο: σήμερα δεν έχει γραφτεί κοπή';
const FILL = Array.from({ length: 30 }, (_, i) => `γραμμή ${i + 1}`);

export function Gallery() {
  const [committed, setCommitted] = useState(false);
  const [shown, setShown] = useState(false);
  const [sheetOpen, setSheetOpen] = useState(false);
  const [formOpen, setFormOpen] = useState(false);
  return (
    <main data-testid="ds-gallery">
      <PageHead heading={TITLE} subtitle={SUB} />
      <HeroCard pill={PILL} heading={SAMPLE.blocked} />
      <SectionHead heading={PILL2} note={SUB} />
      <Card testid="gallery-card">
        {ROWS.map(([name, meta]) => <ListRow key={name} icon={<IconTile name="crops" />} heading={name} meta={meta} trailing={<Chip tone="info">{SAMPLE.info}</Chip>} onClick={() => undefined} />)}
        <ListRow heading={ROWS[0]![0]} meta={ROWS[0]![1]} trailing={<Icon name="lock" />} />
      </Card>
      <section data-testid="gallery-list">
        <List>
          {ROWS.map(([name, meta]) => <Row key={name} leading={<IconTile name="crops" />} heading={name} meta={meta} trailing={<Chip tone="info">{SAMPLE.info}</Chip>} onClick={noop} />)}
          <Row heading={ROWS[0]![0]} meta={ROWS[0]![1]} trailing={<Icon name="lock" />} />
        </List>
      </section>
      <section data-testid="gallery-chips">
        {TONES.map((tone) => <p key={tone}><Chip tone={tone}>{SAMPLE[tone]}</Chip></p>)}
      </section>
      <section data-testid="gallery-viz">
        <BigNum caption={CAP[0]!} value="12" unit="κλούβες" />
        <BigNum caption={CAP[1]!} value={undefined} />
        <BigNum caption={CAP[2]!} value="0" size="small" />
        <StatTile caption={CAP[0]!} value="20" bars={[3, null, 5, 2, 4, 0, 6]} barsCaption={CAP[1]!} />
        <StatTile caption={CAP[0]!} value={undefined} bars={[null, null, null, null, null, null, null]} barsCaption={CAP[1]!} />
        <WeekBars weeks={WEEKS} />
        <WeatherStrip days={DAYS} />
      </section>
      <section data-testid="gallery-brand"><Mark size="var(--thumb)" /><Wordmark latin /></section>
      <section data-testid="gallery-empty">{EMPTY_ARTS.map((a) => <EmptyState key={a} art={a} headline={EMPTY_HEAD} message={EMPTY_BODY} actionLabel={EMPTY_ACTION} onAction={noop} />)}</section>
      <section data-testid="gallery-motion">
        <button type="button" class="btn" data-testid="motion-commit" onClick={() => { setCommitted(true); setShown(true); }}>{MOTION_BTN}</button>
        {committed && <p><CheckDraw /><span class="m-roll" data-testid="motion-roll">{MOTION_NUM}</span></p>}
        {shown && <div class="ds-card m-sheet" data-testid="motion-sheet">{MOTION_BTN}</div>}
        {shown && <span class="m-fade" data-testid="motion-fade"><Chip tone="info">{SAMPLE.info}</Chip></span>}
      </section>
      <section data-testid="gallery-sheet">
        <button type="button" class="btn" data-testid="sheet-open" onClick={() => setSheetOpen(true)}>{SHEET_BTN}</button>
        {sheetOpen && (
          <DetailSheet heading={SHEET_HEAD} icon={<CropIcon slug="spinach" size="calc(var(--tile) - var(--sp-16))" />} onClose={() => setSheetOpen(false)}>
            <SheetFact name={SHEET_NAME} value="12" />
            <SheetFact name={SHEET_NAME} unknown={SHEET_WHY} />
          </DetailSheet>
        )}
        <button type="button" class="btn secondary" data-testid="sheet-form-open" onClick={() => setFormOpen(true)}>{FORM_BTN}</button>
        {formOpen && (   // dv-23: a long form in the shell, to measure the sticky action bar
          <DetailSheet heading={FORM_BTN} onClose={() => setFormOpen(false)} testid="gallery-form-sheet">
            <section data-testid="gallery-form">
              {[1, 2, 3, 4, 5, 6, 7, 8].map((n) => <label class="field" key={n}><span class="ds-muted">{FORM_FIELD} {n}</span><input class="input" data-testid={`gallery-field-${n}`} /></label>)}
              <SheetActions><button type="button" class="btn" data-testid="gallery-form-save">{FORM_SAVE}</button></SheetActions>
              <p class="ds-muted" data-testid="gallery-after-bar">{FORM_NOTE}</p>
            </section>
          </DetailSheet>
        )}
      </section>
      <section data-testid="gallery-crops">
        {CATALOG.map((c) => <div class="gallery-crop" key={c.slug}><span class="ds-tile"><CropIcon slug={c.slug} size="calc(var(--tile) - var(--sp-16))" /></span><CropIcon slug={c.slug} size="var(--thumb)" /><span>{c.el}</span></div>)}
      </section>
      <section data-testid="gallery-fill">{FILL.map((x) => <p key={x}>{x}</p>)}</section>
      <section data-testid="gallery-tags">
        {TAGS.map((x) => <Tag key={x}>{x}</Tag>)}
      </section>
    </main>
  );
}
