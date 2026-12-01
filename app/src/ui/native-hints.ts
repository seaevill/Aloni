// dt-5 (73, 74): the keyboard hints a phone form needs, set in ONE place instead of on every one of ~40 boxes.
//  · every text box tells the «return» key what it does: «next» while another text box follows in the same screen or sheet, «done» on the last one;
//  · a box marked data-kind="name" starts with a capital letter (autocapitalize=words);
//  · a box marked data-kind="code" (ΟΣΔΕ, registration number, batch, lot, prescription) is never auto-capitalised or auto-corrected.
// Only attributes are set; no value is read, changed or defaulted.
const TEXT_TYPES = new Set(['text', 'search', 'tel', 'email', 'url', 'number', 'password']);
const isText = (e: HTMLInputElement): boolean => TEXT_TYPES.has(e.type) && !e.hidden && !e.disabled;

// Some WebKit builds (the Linux one the CI runs) set the attribute fine but have no `enterKeyHint` property on elements; give them the standard reflecting one so the page (and the tests) can read it.
if (typeof HTMLElement !== 'undefined' && !('enterKeyHint' in HTMLElement.prototype)) {
  Object.defineProperty(HTMLElement.prototype, 'enterKeyHint', { configurable: true, get(this: HTMLElement) { return this.getAttribute('enterkeyhint') ?? ''; }, set(this: HTMLElement, v: string) { this.setAttribute('enterkeyhint', v); } });
}

export function applyHints(root: ParentNode = document): void {
  for (const e of root.querySelectorAll<HTMLInputElement>('input[data-kind]')) {
    if (e.dataset.kind === 'name') { e.setAttribute('autocapitalize', 'words'); e.setAttribute('spellcheck', 'false'); }
    if (e.dataset.kind === 'code') { e.setAttribute('autocapitalize', 'characters'); e.setAttribute('autocorrect', 'off'); e.setAttribute('spellcheck', 'false'); }
  }
  const groups = new Map<Element, HTMLInputElement[]>();
  for (const e of root.querySelectorAll<HTMLInputElement>('input')) {
    if (!isText(e)) continue;
    const scope = e.closest('.ds-sheet-body, section, main') ?? document.body;
    groups.set(scope, [...(groups.get(scope) ?? []), e]);
  }
  for (const list of groups.values()) list.forEach((e, i) => { const hint = i < list.length - 1 ? 'next' : 'done'; if (e.getAttribute('enterkeyhint') !== hint) e.setAttribute('enterkeyhint', hint); });
}

let queued = false;
export function watchHints(): void {
  if (typeof document === 'undefined' || typeof MutationObserver === 'undefined') return;
  const run = (): void => { queued = false; applyHints(); };
  new MutationObserver(() => { if (!queued) { queued = true; requestAnimationFrame(run); } }).observe(document.body, { childList: true, subtree: true });
  applyHints();
}
