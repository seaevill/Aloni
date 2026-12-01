import { useLayoutEffect } from 'preact/hooks';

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
    window.scrollTo(0, 0);
    if (hideTabs) document.body.setAttribute('data-form', '');
    return () => {
      if (hideTabs) document.body.removeAttribute('data-form');
      if (leaveTop) { requestAnimationFrame(() => { leaveTop = false; window.scrollTo(0, 0); }); return; }   // the form and its BackBar both clean up in one commit: the flag stays up until the frame
      if (y > 0) { let n = 0; const back = (): void => { window.scrollTo(0, y); if (Math.abs(window.scrollY - y) > 2 && n++ < 40) requestAnimationFrame(back); }; requestAnimationFrame(back); }   // the screen under it is drawn again first: try until it is tall enough
    };
  }, []);
}
