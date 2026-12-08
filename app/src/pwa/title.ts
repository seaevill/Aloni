import { APP_NAME, APP_NAME_EL } from '../config';
import { lang, t, type I18nKey } from '../i18n';
import type { Tab } from '../ui/nav';

// dt-9 (81): the document title names the screen («<screen> · <name>»): the app switcher and VoiceOver read it. One place, set from App.tsx; the names are the tab names the bar already shows.
const TAB_TITLE: Record<Tab, I18nKey> = { today: 'tab.today', crops: 'ui.tab.crops', parcels: 'tab.parcels', orders: 'ui.tab.orders', stock: 'stock.title', more: 'tab.more' };

/** The i18n key of the screen being shown: the worker's screen has its own title. */
export const sectionKey = (tab: Tab, worker: boolean): I18nKey => (worker ? 'worker.title' : TAB_TITLE[tab]);

/** «<screen> · <name>» (no screen = the bare name: sign-in, first run): the Greek name in Greek, the Latin one on a Turkish, English or Hindi phone. Reads the language signal, so a render that calls it follows a language change. */
export function docTitle(section: I18nKey | undefined): string {
  const name = lang.value === 'el' ? APP_NAME_EL : APP_NAME;
  return section === undefined ? name : `${t(section)} · ${name}`;
}

/** The one place that writes the title (a .ts file: screens must not assign text to the page, lint U04). */
export const setDocTitle = (title: string): void => { document.title = title; };
