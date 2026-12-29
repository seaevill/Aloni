import type { ComponentChildren } from 'preact';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { signal } from '@preact/signals';
import { DEMO_FARM_ID } from '../../config';
import { activeFarm } from '../../db';
import { t } from '../../i18n';
import { DemoRibbon } from '../DemoRibbon';
import { Icon } from '../icons/Icon';
import { SyncChip } from '../states';

// The app bar (design system v2, dv-13, docs/design/v2/PLAN.md §3): ONE header for every screen, replacing the forest band.
// A sticky 52 px bar with at most 2 icon buttons, the Demo strip right under it (in the page, not sticky) and, on a screen with a back button (arrow + the PARENT screen's name), the big title below.
// A tab root has no back button, so its title lives IN the bar: big at the top of the page, shrinking to a row title once the page scrolls (this keeps the lists as dense as the old ribbon + title did).
// When the page scrolls the Demo strip leaves, so the bar shows a small «ΕΠΙΔΕΙΞΗ» chip instead: the Demo mark is always on screen.

/** How many app bars are mounted: while one is, it draws the Demo strip itself and the shell's own (sticky) strip stays away. */
export const appBars = signal(0);

export type AppBarBack = { label: string; onClick: () => void; testid?: string };

// dt-4: a screen that draws its own <h1> (a form, a detail) passes no `heading`: the bar then shows that h1's text small once it has scrolled away.
export function AppBar({ heading, subtitle, back, actions, aside, testid }: {
  heading?: ComponentChildren; subtitle?: ComponentChildren; back?: AppBarBack;
  actions?: ComponentChildren; aside?: ComponentChildren; testid?: string;
}) {
  const bar = useRef<HTMLDivElement>(null);
  const title = useRef<HTMLHeadingElement>(null);
  const strip = useRef<HTMLDivElement>(null);
  const [state, setState] = useState({ line: false, title: false, strip: false, own: '' });
  const demo = activeFarm.value === DEMO_FARM_ID;
  const inBar = back === undefined;
  useLayoutEffect(() => { appBars.value += 1; return () => { appBars.value -= 1; }; }, []);
  useEffect(() => {
    const on = () => {
      const barEl = bar.current;
      if (barEl === null) return;
      const barBottom = barEl.getBoundingClientRect().bottom;
      const gone = (el: HTMLElement | null): boolean => el !== null && el.getBoundingClientRect().bottom <= barBottom;   // scrolled up under the bar
      const own = title.current === null ? barEl.parentElement?.querySelector('h1') ?? null : null;      // the screen's own title (no `heading` given)
      const next = { line: window.scrollY >= 8, title: gone(title.current ?? own), strip: gone(strip.current), own: own?.textContent ?? '' };
      setState((s) => (s.line === next.line && s.title === next.title && s.strip === next.strip && s.own === next.own ? s : next));
    };
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  // hata-183: what the bar gives up (or gains: the Demo chip) when the page scrolls stays in the page as its bottom margin, so nothing below moves and scroll anchoring can stay on.
  // Both states are measured AHEAD, only at the very top (the engine anchors nothing there), so margin and height change together (CSS). Until then anchoring stays off.
  useLayoutEffect(() => {   // every render: the actions may arrive without changing the height at the top
    const el = bar.current!;
    if (!inBar || navigator.vendor.startsWith('Apple')) return;   // WebKit: never measured, so anchoring stays off as before (CI: it did not hold the view, and a restored scroll came back short)
    const measure = () => {
      const d = el.dataset, chip = (el.querySelector('.ds-appbar-chip') as HTMLElement | null)?.dataset;
      if (window.scrollY) { if (d.measured !== `${el.offsetWidth}`) delete d.measured; return; }   // a new width while scrolled: the old numbers do not hold
      if (d.line !== 'no') return;   // back at the top but not drawn yet: the next render measures
      const shown = chip?.shown;
      const height = (c: string) => { if (chip) chip.shown = c; return el.getBoundingClientRect().height; };
      const top = height('no');
      d.probe = '';   // the scrolled title size without writing data-line, which others watch (hata-179 counts its changes)
      for (const c of ['no', 'yes']) el.style.setProperty(`--hold-${c}`, `${top - height(c)}px`);
      delete d.probe;
      if (chip) chip.shown = shown;
      d.measured = `${el.offsetWidth}`;
    };
    const seen = new ResizeObserver(measure);   // fires at once, then on a new size (back at the top too)
    seen.observe(el);
    measure();
    return () => seen.disconnect();
  });
  const h1 = heading === undefined ? null : <h1 class="ds-appbar-title" tabIndex={-1} ref={title}>{heading}</h1>;
  return (
    <>
      <div class="ds-appbar" ref={bar} data-testid={testid ?? 'appbar'} data-mode={inBar ? 'title' : 'back'} data-line={state.line ? 'yes' : 'no'}>
        {back !== undefined && <button type="button" class="ds-appbar-back back" data-testid={back.testid ?? 'appbar-back'} onClick={back.onClick}><Icon name="back" /><span>{back.label}</span></button>}
        {inBar ? h1 : <span class="ds-appbar-small" data-shown={state.title ? 'yes' : 'no'} aria-hidden="true" data-testid="appbar-small">{heading ?? state.own}</span>}
        {demo && <span class="ds-appbar-chip" data-shown={state.strip ? 'yes' : 'no'} data-testid="demo-chip" aria-hidden={state.strip ? undefined : 'true'}>{t('badge.demo')}</span>}
        {inBar && aside}
        {actions !== undefined && <span class="ds-appbar-actions" data-testid="appbar-actions">{actions}</span>}
      </div>
      <div class="ds-appbar-strip" ref={strip}><DemoRibbon /></div>
      {!inBar && h1 !== null && <div class="ds-appbar-titlerow">{h1}{aside}</div>}
      {subtitle !== undefined && <p class="ds-appbar-sub">{subtitle}</p>}
      <SyncChip />     {/* dv-23: the sync status is a line under the title, in the subtitle's own style */}
    </>
  );
}
