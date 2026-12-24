import { useLayoutEffect } from 'preact/hooks';

/** hata-181: at large text the worker's bottom tray can be two rows high. The sticky save button, the «ready offline» note and the room left for it follow the REAL heights (CSS: --worker-tray-h, --worker-note-h). */
export function useTrayHeights(): void {
  useLayoutEffect(() => {
    const tray = document.querySelector<HTMLElement>('[data-testid="worker-actions"]');
    const around = tray?.parentElement?.parentElement;   // the note is a sibling of the worker's <main>
    if (!tray || !around || typeof ResizeObserver !== 'function') return undefined;
    const root = document.documentElement.style;
    const set = (name: string, el: HTMLElement | null) => { if (el) root.setProperty(name, `${el.offsetHeight}px`); else root.removeProperty(name); };   // no note: tokens.css says its room
    const measure = () => {
      const note = document.querySelector<HTMLElement>('.offline-note');
      if (note) sizes.observe(note);
      set('--worker-tray-h', tray); set('--worker-note-h', note);
    };
    const sizes = new ResizeObserver(measure);
    const shown = new MutationObserver(measure);
    sizes.observe(tray); shown.observe(around, { childList: true }); measure();
    return () => { sizes.disconnect(); shown.disconnect(); };
  });
}
