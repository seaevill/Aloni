// hata-41: where the focus goes when a detail sheet closes. A sheet that opens remembers the thing that opened it (the OPENER: the element tapped, or the focused one for a key); when the sheet closes the focus goes back to it.
// A sheet opened from a sheet returns step by step. An opener that is gone sends the focus to the page's heading, else to the main region: never to <body>.
//
// It watches the page instead of being called by every sheet: every sheet is a `.ds-sheet-layer` (DetailSheet), so one watcher serves all of them, whoever draws them (the address host, a screen's own state).
// It is a lazy chunk (main.tsx imports it right after the first screen, like the languages and the lazy screens): the first-load budget has no room for it and it is only needed after a first tap.
const LAYER = '.ds-sheet-layer';
const OPENABLE = 'button, [role="button"], a[href], summary, [tabindex]';
const FRESH_MS = 1500;      // a tap older than this did not open the sheet
const TRIES = 30;           // frames an opener may take to be drawn again (a sheet that loads its rows)

/** What is needed to find the opener again once the list is drawn anew: the element itself, and its test id and text (a removed element keeps both). */
interface Opener { el: HTMLElement; id: string | undefined; label: string }
/** One open sheet: its layer, who it is (test id + heading, to know it again when it comes back) and what opened it. */
interface Open { el: Element; key: string; opener: Opener | undefined }

let lastTap: { target: Element; at: number } | undefined;      // WebKit does not focus a button on a tap, so the focused element alone is not the opener
let lastFocus: Element | undefined;                           // the last thing focused that is not a heading (a sheet takes the focus to its heading when it opens)
document.addEventListener('click', (e) => { lastTap = { target: e.target as Element, at: e.timeStamp }; }, true);
document.addEventListener('keydown', () => { lastTap = undefined; }, true);      // a key press after a tap: the focused element is what the key is on
document.addEventListener('focusin', (e) => { const t = e.target as Element; if (!/^H[1-6]$/.test(t.tagName)) lastFocus = t; }, true);

/** The tap if it is fresh (never a close button), else the focused element. */
function openerNow(): Opener | undefined {
  const tap = lastTap && performance.now() - lastTap.at < FRESH_MS ? lastTap.target.closest<HTMLElement>(OPENABLE) : null;
  lastTap = undefined;
  const el = tap && !tap.closest('[data-testid="sheet-close"]') ? tap : lastFocus instanceof HTMLElement && lastFocus.matches(OPENABLE) && !lastFocus.closest('[data-testid="sheet-close"]') ? lastFocus : undefined;
  return el && { el, id: el.dataset.testid, label: el.textContent ?? '' };
}

/** The opener itself if it is still on the page, else the one that looks the same, in the open sheet first and then on the page. */
function find(o: Opener): HTMLElement | undefined {
  if (o.el.isConnected) return o.el;
  for (const root of [...document.querySelectorAll(LAYER)].reverse().concat(document.querySelector('main') ?? [])) {
    const same = [...root.querySelectorAll<HTMLElement>(OPENABLE)].find((b) => b.dataset.testid === o.id && (b.textContent ?? '') === o.label);
    if (same) return same;
  }
  return undefined;
}

let token = 0;
/** Nobody chose the focus: the page itself, or a heading (the sheet that comes back focuses its own heading). A box or a button the user moved to is never taken (hata-36). */
function free(): boolean {
  const a = document.activeElement;
  return !a || a === document.body || a === document.documentElement || /^H[1-6]$/.test(a.tagName);
}

function fallback(): void {
  const target = document.querySelector<HTMLElement>('main h1') ?? document.querySelector<HTMLElement>('main');
  if (!target) return;
  if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
  target.focus({ preventScroll: true });
}

/** Gives the focus back to `o` (now if it is on the page, else as soon as it is drawn, for about half a second), and to the page's heading or main region if it never comes. */
function giveBack(o: Opener | undefined): void {
  const mine = ++token;
  const go = (left: number): void => {
    if (mine !== token || !free()) return;      // another sheet opened, or the user went to a box: nothing is taken from them
    const el = o && find(o);
    if (el) { el.focus({ preventScroll: true }); return; }
    if (o && left > 0) { requestAnimationFrame(() => go(left - 1)); return; }
    fallback();
  };
  go(TRIES);
}

const keyOf = (l: Element): string => `${(l as HTMLElement).dataset.testid ?? ''}|${l.querySelector('h2')?.textContent ?? ''}`;
const layersIn = (n: Node): Element[] => (n instanceof Element ? (n.matches(LAYER) ? [n] : [...n.querySelectorAll(LAYER)]) : []);

// The sheets that are open, from the first to the last. A sheet that opens while another leaves in the same moment (crop sheet → planting sheet) leaves the first one UNDERNEATH: when it comes back (same test id and heading)
// the focus goes to the row that opened the one above it; the last close returns it to the card on the page.
const sheets: Open[] = [];
/** Starts watching. `wanted()`: the sheet the app says is open (the address signal), which may not be drawn yet (main.tsx passes it: this chunk does not import the app's own modules, which would make the bundler split them out of the first load). */
export function watch(wanted: () => unknown): void {
  new MutationObserver((records) => {
    const added: Element[] = []; const removed: Element[] = [];
    for (const r of records) { r.addedNodes.forEach((n) => added.push(...layersIn(n))); r.removedNodes.forEach((n) => removed.push(...layersIn(n))); }
    const now = added.filter((l) => l.isConnected); const gone = removed.filter((l) => !l.isConnected);
    if (now.length === 0 && gone.length === 0) return;
    for (const l of now) {
      const key = keyOf(l); const under = sheets.findIndex((e) => e.key === key && !e.el.isConnected);
      if (under >= 0) {      // back to a sheet that was underneath: the one above it is closed
        const above = sheets.splice(under + 1);
        sheets[under].el = l;
        if (above.length > 0) giveBack(above[0].opener);
      } else sheets.push({ el: l, key, opener: openerNow() });      // a sheet opened
    }
    if (now.length > 0) return;
    if (wanted() && !document.querySelector(LAYER)) return;      // the address wants a sheet that is not drawn yet (it loads its rows first): the one that left stays underneath
    if (document.querySelector(LAYER)) {      // a sheet closed with another still open: the focus goes back to what opened it
      const at = sheets.findIndex((e) => gone.includes(e.el));
      if (at >= 0) giveBack(sheets.splice(at, 1)[0].opener);
    } else if (sheets.length > 0) giveBack(sheets.splice(0)[0].opener);      // the last one closed: back to the card on the page
  }).observe(document.body, { childList: true, subtree: true });
}
