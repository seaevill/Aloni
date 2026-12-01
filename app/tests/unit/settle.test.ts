import { afterEach, describe, expect, it, vi } from 'vitest';
import { settled } from '../../src/ui/settle';

// hata-40: the stored worker view is read before the owner screen shows; a read that fails or never settles must not leave the screen blank.
afterEach(() => vi.useRealTimers());
describe('settled', () => {
  it('resolves when the read is kept', async () => { await expect(settled(Promise.resolve(1), 1500)).resolves.toBeUndefined(); });
  it('resolves (never rejects) when the read fails', async () => { await expect(settled(Promise.reject(new Error('blocked')), 1500)).resolves.toBeUndefined(); });
  it('resolves after the timeout when the read never settles', async () => {
    vi.useFakeTimers();
    let done = false;
    void settled(new Promise(() => undefined), 1500).then(() => { done = true; });
    await vi.advanceTimersByTimeAsync(1499);
    expect(done).toBe(false);
    await vi.advanceTimersByTimeAsync(2);
    expect(done).toBe(true);
  });
});
