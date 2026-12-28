// hata-182: a batch code whole on one line. Wider than its box, its letters shrink, down to 14 px; longer even then, it wraps. The code itself is never changed or cut.
// In the first-load chunk on purpose: a first session that is offline must draw it.
/** Ref of the `bdi` that holds a lot's batch code. */
export function fitCode(el: HTMLElement | null): void {
  // screen, text size and Daylight mode all change the box around it; fitting waits for the next frame (no resize loop)
  if (el) new ResizeObserver(() => requestAnimationFrame(() => {
    const s = el.style;
    s.cssText = '';
    const k = el.clientWidth / el.scrollWidth;   // stock-v2.css («bdi») caps it at the room there is; the scroll width is the code's own
    if (!(k < 1)) return;   // fits, or an inline bdi (both widths 0)
    s.fontSize = `max(14px,${k * 97}%)`;   // 97, not 100: letter spacing does not shrink with the letters
    if (el.scrollWidth > el.clientWidth) s.whiteSpace = 'normal';
  })).observe(el.parentElement!);
}
