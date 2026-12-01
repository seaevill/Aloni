import { DEMO_FARM_ID } from '../config';
import { activeFarm } from '../db';
import { t } from '../i18n';
import { Icon } from './icons/Icon';
import { appBars } from './ds/AppBar';

/** The ONE demo mark (design sprint §1.12): a full-width amber strip, sticky unless an app bar owns it (dv-13), on every screen while the Demo farm is active; never dismissable; none on the real farm. It replaces the old pill, header badge and intro sentence. */
export function DemoRibbon({ unlessBar = false }: { unlessBar?: boolean }) {
  if (unlessBar && appBars.value > 0) return null;      // an app bar draws the strip itself (under the bar, leaving as a chip in the bar); this sticky one is for the screens that have no bar yet
  return activeFarm.value === DEMO_FARM_ID
    ? <p class="demo-ribbon" role="note" data-testid="demo-banner"><Icon name="info" size="var(--icon-sm)" /><span>{t('demo.banner')}</span></p>
    : null;
}
