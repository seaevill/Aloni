import { installErrorLog } from './diag/errorlog';
import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import './ui/fonts.css';
import './ui/tokens.css';
import './ui/styles.css';
import './ui/ds/ds.css';
import './ui/ds/motion.css';
import { App } from './ui/App';
import { sheet } from './ui/nav';
import { warmLazyScreens } from './ui/lazyScreen';
import { bootFailed, db, initDb } from './db';
import { effect } from '@preact/signals';
import { ensureAllLangs, ensureLang, lang } from './i18n';
import { bootSync } from './sync/boot';
import { loadSun } from './ui/sunmode';
import './pwa/theme';
import { watchHints } from './ui/native-hints';
import { onNeedRefresh, onOfflineReady, setApply, watchDirty, watchForUpdates } from './pwa/update';

document.documentElement.lang = lang.value;
setApply(registerSW({ immediate: true, onNeedRefresh, onOfflineReady, onRegisteredSW: (_url, reg) => watchForUpdates(reg) }).bind(null, true) as () => void);
watchDirty();
installErrorLog(db);      // the app's own errors are kept on this phone only (Info → «Αναφορά σφάλματος»); nothing is sent
setTimeout(() => window.__aloniBootFail?.(), 8000);      // the boot did not settle in 8 s (the database never answers): public/boot-watchdog.js shows its sentence and «Επιδιόρθωση» while the logo is still the only thing on screen; the app replaces it if it boots later
void initDb().finally(async () => {
  await loadSun().catch(() => undefined);      // «Φως ημέρας» before the first screen: no flash of the normal look
  await ensureLang(lang.value).catch(() => undefined);      // the phone's language (not Greek) is loaded before the first screen

  document.querySelector('#app > .splash')?.remove();      // the static opening logo from index.html goes when the first real screen is drawn (it used to stay under every page)
  if (import.meta.env.VITE_DS_GALLERY === 'true' && location.search.includes('ds-gallery')) { const { Gallery } = await import('./ui/ds/Gallery'); render(<Gallery />, document.getElementById('app')!); return; }   // never in production
  render(<App />, document.getElementById('app')!); watchHints();
  let syncStarted = false;
  effect(() => { if (!bootFailed.value && !syncStarted) { syncStarted = true; void bootSync(); } });      // the sync rounds start once the phone's own tables have been read (a failed start-up that is retried starts them then)
  void ensureAllLangs().catch(() => undefined);      // warm the other languages right after the first screen (they are then in the cache before the phone goes offline)
  void import('./ui/sheetFocus').then((m) => m.watch(() => sheet.value), () => undefined);      // hata-41: the focus goes back to the opener when a sheet closes (a lazy chunk: watches the sheets from here on)
  void warmLazyScreens();      // same for the screens kept out of the first load (Άλλα: Αρχείο ψεκασμών, Ταμείο, Εργάτες, Πληροφορίες, weekly report; Παραγγελίες: Πελάτες): imported now, so they open offline later
});

