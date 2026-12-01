/** Resolves when the promise settles (kept OR failed) or after `ms`, whichever comes first: a read that never settles (another tab's upgrade blocks the database) must not leave a screen blank for ever. Never rejects. */
export function settled(p: Promise<unknown>, ms: number): Promise<void> {
  return new Promise<void>((done) => {
    const timer = setTimeout(done, ms);
    const end = () => { clearTimeout(timer); done(); };
    p.then(end, end);
  });
}
