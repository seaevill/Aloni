import { useLayoutEffect } from 'preact/hooks';
import { t } from '../i18n';
import { AppBar } from './ds/AppBar';
import { useFormMode } from './useFormMode';

/**
 * A screen opened from a list: its heading takes the focus when it opens (a screen-reader user hears where she is), and when it closes the focus goes back to the
 * row that opened it. The opener is found again by its test id and its text, because the list is drawn anew after the screen closes.
 */
/** The last button tapped: when a screen opens, that was the row that opened it (the row itself is gone from the page by then). */
let lastTapped: { id: string | undefined; label: string } | undefined;
if (typeof document !== 'undefined') document.addEventListener('click', (e) => { const b = (e.target as HTMLElement | null)?.closest('button'); if (b) lastTapped = { id: b.dataset.testid, label: b.textContent ?? '' }; }, true);

function useFocusHeading(): void {
  // Focus during commit, before a delayed effect can interrupt typing.
  useLayoutEffect(() => {
    const id = lastTapped?.id; const label = lastTapped?.label ?? '';
    const h1 = document.querySelector<HTMLElement>('main h1');
    h1?.focus({ preventScroll: true });      // the heading of such a screen has tabIndex={-1}: focusable by a script, not a tab stop
    return () => {
      requestAnimationFrame(() => {
        // hata-36: this frame can come late (a loaded runner, a slow phone), when the next screen is already open and the user is typing or has tapped something. Focus is only returned while nothing
        // the user chose has it: the page itself (the closing screen's focused element is gone) or a heading (the screen that opens next focuses its own heading). Never taken from a box, a button or a list.
        const now = document.activeElement;
        if (now && now !== document.body && now !== document.documentElement && !/^H[1-6]$/.test(now.tagName)) return;
        const rows = [...document.querySelectorAll<HTMLElement>('main button')];
        (rows.find((b) => b.dataset.testid === id && b.textContent === label) ?? rows.find((b) => b.textContent === label))?.focus({ preventScroll: true });
      });
    };
  }, []);
}

/** The header of every screen that is not a tab (dt-4): the ONE app bar with a back button, the Demo strip under it and the chip in the bar once it leaves. The screen keeps its own <h1> (its heading takes the focus when it opens). */
export function BackBar({ onBack, testId, form = false }: { onBack: () => void; testId?: string; form?: boolean }) {
  useFocusHeading();
  useFormMode(form);   // form: the bottom tabs are hidden while it is open
  return <AppBar back={{ label: t('info.back'), onClick: onBack, testid: testId }} />;
}
