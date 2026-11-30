import { useMemo } from 'preact/hooks';
import { SHEET_SECTIONS, pairsWithoutSignedLabel } from '../content/agronomist-sheet';
import { activeFarm } from '../db';
import { t } from '../i18n';
import { DetailSheet } from './ds';
import { nameOf } from './screens';
import { registerSheet, type SheetProps } from './sheets';
import { useRows } from './useRows';
import './agronomist-sheet.css';

const joined = (a: string, b: string): string => a + ' · ' + b;
// «Φύλλο για τον γεωπόνο» (tp-13): a printable page. Every [SET] threshold of RULES.md is an EMPTY box; every product × crop pair the farm used (or entered) without a signed label gets an empty label row.
// The page holds no value of the app's own, no default and no suggestion: the agronomist writes on the paper, Bora enters it later through the normal screens.
function AgronomistSheet({ close }: SheetProps) {
  const products = useRows('products'); const crops = useRows('crops'); const sprays = useRows('job_spray'); const links = useRows('job_plantings'); const plantings = useRows('plantings'); const labels = useRows('label_uses');
  const all = [products, crops, sprays, links, plantings, labels];
  const own = (r: ReturnType<typeof useRows>) => (r.rows ?? []).filter((x) => x.farm_id === activeFarm.value && !x.deleted_at);
  const loaded = all.every((r) => r.rows !== null);
  const pairs = useMemo(() => (loaded ? pairsWithoutSignedLabel({ sprays: own(sprays), links: own(links), plantings: own(plantings), labels: own(labels) }) : []), [loaded, sprays.rows, links.rows, plantings.rows, labels.rows]);
  const nameIn = (rows: ReturnType<typeof useRows>, id: string) => { const r = own(rows).find((x) => x.id === id); return r ? nameOf(r) : t('ui.unknown'); };
  const field = (key: 'labeluse.dose' | 'labeluse.phi' | 'labeluse.rei' | 'labeluse.maxApps' | 'signoff.by' | 'signoff.on') => <span class="ag-field"><span>{t(key)}</span><span class="ag-box" /></span>;
  return (
    <DetailSheet heading={t('ui.agsheet.title')} onClose={close} testid="agsheet">
      <section class="agsheet" data-testid="agsheet-page">
        <h1 class="ag-title">{t('ui.agsheet.title')}</h1>
        {SHEET_SECTIONS.map((s) => (
          <div class="ag-section" key={s.rule}>
            <h3>{t(s.titleKey as 'rule.frost')}</h3>
            <ul>{s.items.map((i) => (
              <li class="ag-row" data-testid="ag-row" key={i.param}>
                <span class="ag-id">{joined(s.rule, i.param)}</span><span class="ag-box" data-testid="ag-box" />{i.unit ? <span class="ag-unit">{i.unit}</span> : null}
              </li>
            ))}</ul>
          </div>
        ))}
        <div class="ag-section" data-testid="ag-pairs">
          <h3>{t('labeluse.title')}</h3>
          {pairs.map((p) => (
            <div class="ag-pair" data-testid="ag-pair" key={p.productId + p.cropId}>
              <strong>{joined(nameIn(products, p.productId), nameIn(crops, p.cropId))}</strong>
              {field('labeluse.dose')}{field('labeluse.phi')}{field('labeluse.rei')}{field('labeluse.maxApps')}{field('signoff.by')}{field('signoff.on')}
            </div>
          ))}
        </div>
      </section>
      <button type="button" class="btn ag-print" data-testid="agsheet-print" onClick={() => window.print()}>{t('register.print')}</button>
    </DetailSheet>
  );
}
registerSheet('agsheet', AgronomistSheet);
