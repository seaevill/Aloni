import { useEffect, useRef, useState } from 'preact/hooks';
import { activeFarm, dataVersion, deleteDemo, farmLabel, hasDemo, legacyKept, loadDemo, loadDemoSeason, realFarmId } from '../db';
import { AUTH_ENABLED, DEMO_FARM_ID } from '../config';
import { t } from '../i18n';
import { isStandalone } from '../backup/warnings';
import { BackBar } from './BackBar';
import { Card, List, Row } from './ds';
import { Backup } from './Backup';
import { DemoLoadError, demoLoaded, focusToday, FRAMES, runDemo } from './demoAction';
import { GoLive } from './GoLive';
import { tab, workerView } from './nav';
import { Notifications } from './Notifications';
import { Readiness } from './Readiness';
import { SettingsBox } from './SettingsBox';
import { SignIn } from './SignInLazy';
import { showUndo } from './Toast';
import { setSun, sunMode } from './sunmode';

/** Άλλα → «Ρυθμίσεις και σύνδεση»: everything that used to sit under the menu on the same page (screen, farm, Demo, sign-in, backup, notifications), moved here unchanged so Άλλα itself stays short (is-9). */
export function MoreSettings({ onBack }: { onBack: () => void }) {
  const [busy, setBusy] = useState<'' | 'demo' | 'season'>('');
  const here = useRef(true);
  useEffect(() => () => { here.current = false; }, []);
  // ev-48 (U24): a finished load opens Σήμερα of the Demo farm (the result, not a small line in a long settings page). Only while the farmer is still on this screen: a bottom-bar tap made while it loads wins (hata-48).
  // Opening Σήμερα closes this screen like any tab tap does: its history entry is handed back by backstack.ts, and the address follows the open tab (hata-44, hata-100).
  const load = async (kind: 'demo' | 'season', run: () => Promise<void>) => { setBusy(kind); try { if (await runDemo('settings', run) && here.current && tab.value === 'more') { tab.value = 'today'; demoLoaded.value = 'today'; focusToday(FRAMES); } }   // hata-106: Σήμερα says «loaded» once and takes the focus on its heading
 finally { setBusy(''); } };   // dt-8 (63): «Φόρτωση…» on the button while it works
  const openedFrom = [t(isStandalone() ? 'more.openedFrom.home' : 'more.openedFrom.safari'), t('more.openedFrom.note')].join(' ');
  const demoLabel = t(hasDemo.value ? 'more.resetDemo' : 'more.loadDemo');
  const pick = (id: string) => { activeFarm.value = id; dataVersion.value++; };
  return (
    <section class="more-v2">
      <BackBar onBack={onBack} />
      <h1 tabIndex={-1}>{t('more.settings')}</h1>
      <h2>{t('ui.sun.title')}</h2>
      <Card>
        <div class="seg two" role="group" aria-label={t('ui.sun.title')} data-testid="sun-toggle">
          <button aria-pressed={!sunMode.value} data-testid="sun-off" onClick={() => void setSun(false)}>{t('ui.sun.off')}</button>
          <button aria-pressed={sunMode.value} data-testid="sun-on" onClick={() => void setSun(true)}>{t('ui.sun.on')}</button>
        </div>
        <p class="ds-muted">{t('ui.sun.note')}</p>
      </Card>

      <h2>{t('more.activeFarm')}</h2>
      <Card>
        <div class="seg two">
          {[realFarmId.value, ...(hasDemo.value ? [DEMO_FARM_ID] : [])].map((id) => (
            <button key={id} aria-pressed={activeFarm.value === id} onClick={() => pick(id)}>{farmLabel(id)}</button>
          ))}
        </div>
      </Card>

      <h2>{t('ui.more.group.demo')}</h2>
      <Card>
        <button class={AUTH_ENABLED ? 'btn secondary' : 'btn'} data-testid="demo-load" disabled={busy !== ''} aria-busy={busy === 'demo'} onClick={() => void load('demo', loadDemo)}>{busy === 'demo' ? t('ui.loading') : demoLabel}</button>
        <button class="btn secondary" data-testid="demo-season-load" disabled={busy !== ''} aria-busy={busy === 'season'} onClick={() => void load('season', loadDemoSeason)}>{busy === 'season' ? t('ui.loading') : t('more.demoSeason')}</button>
        <DemoLoadError where="settings" />
        {hasDemo.value && (
          <button class="btn danger" onClick={async () => { if (await runDemo('settings', deleteDemo)) showUndo(t('more.demoRemoved'), () => loadDemo()); }}>{t('more.removeDemo')}</button>
        )}
        <p class="ds-muted">{t('more.demoNote')}</p>
      </Card>
      {activeFarm.value === DEMO_FARM_ID && <List><Row testid="open-worker-view" heading={t('more.workerView')} onClick={() => { workerView.value = ''; }} /></List>}   {/* dv-11b: moved here from the Άλλα menu; Demo only, as before */}
      <Readiness part="owner" />
      <GoLive />
      <p class="muted" data-testid="this-phone">{t('more.thisPhone')}</p>
      <p class="muted" data-testid="opened-from">{openedFrom}</p>
      <SignIn />
      <Backup />
      <SettingsBox />
      <Notifications />
      {legacyKept.value && <p class="draft" role="note">{t('more.legacyKept')}</p>}
      <details class="ds-card" data-testid="dev-section">
        <summary>{t('dev.title')}</summary>
        <Readiness part="dev" />
      </details>
    </section>
  );
}
