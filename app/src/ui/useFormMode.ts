import { useLayoutEffect } from 'preact/hooks';
import { tab } from './nav';

if (typeof history !== 'undefined') history.scrollRestoration = 'manual';   // the browser's own restore after a Back would undo ours (it jumps to the top)

let leaveTop = false;
/** hata-51: the form was saved and closes: the screen under it opens at the TOP, where its confirmation line is, not back at the scroll the farmer had before (which would hide the line above the view). */
export const leaveAtTop = (): void => { leaveTop = true; };

/**
 * A screen opened from a list (dt-5, findings 68 + 71): it opens at the TOP (not at the half-way point the list was scrolled to), and Back puts the page where it was.
 * With `hideTabs` the bottom tabs are gone while it is open (a form: one stray tap on «Άλλα» must not drop what was typed).
 */
export function useFormMode(hideTabs: boolean): void {
  useLayoutEffect(() => {
    const y = window.scrollY;
    const openedIn = tab.value;
    window.scrollTo(0, 0);
    if (hideTabs) document.body.setAttribute('data-form', '');
    return () => {
      if (hideTabs) document.body.removeAttribute('data-form');
      if (leaveTop) { requestAnimationFrame(() => { leaveTop = false; window.scrollTo(0, 0); }); return; }   // the form and its BackBar both clean up in one commit: the flag stays up until the frame
      // hata-148: the old scroll is put back only when the screen is left by Back (the tab is the one it was opened in). A tab tap leaves for ANOTHER tab, which opens at the top and is the person's now: the loop never starts, and one
      // already running stops the moment the tab changes (it used to pull the new tab to the old 300 px, and on a short page undo the person's own scroll on every frame for ~0.7 s).
      if (y > 0 && tab.value === openedIn) { let n = 0; const back = (): void => { if (tab.value !== openedIn) return; window.scrollTo(0, y); if (Math.abs(window.scrollY - y) > 2 && n++ < 40) requestAnimationFrame(back); }; requestAnimationFrame(back); }   // the screen under it is drawn again first: try until it is tall enough
    };
  }, []);
}
