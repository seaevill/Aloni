import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Session } from '../../src/auth/gotrue';

// hata-85: «Αποσύνδεση» must clear the session even when the role cannot be written (a storage error), and must still tell the server.
const mocks = vi.hoisted(() => ({ remember: vi.fn(), save: vi.fn(), revoke: vi.fn(), flag: vi.fn() }));
vi.mock('../../src/auth/role', async () => { const { signal } = await import('@preact/signals'); return { rememberSignedOutOwner: mocks.remember, signOutNotReached: signal(false), storeSignOutNotReached: mocks.flag }; });
vi.mock('../../src/auth/store', () => ({ saveSession: mocks.save }));
vi.mock('../../src/auth/signout', () => ({ revokeOnServer: mocks.revoke }));
const s: Session = { access_token: 'a0', refresh_token: 'r0', expires_at: 10_000_000, email: 'bora@example.org', user_id: 'u1' };

describe('signOut (hata-85)', () => {
  beforeEach(() => { mocks.remember.mockReset().mockResolvedValue(undefined); mocks.save.mockReset().mockResolvedValue(undefined); mocks.revoke.mockReset().mockResolvedValue('closed'); mocks.flag.mockReset().mockResolvedValue(undefined); });
  it('clears the session when the role is written, then tells the server', async () => {
    const { signOut } = await import('../../src/auth/signout-flow');
    await signOut(s);
    expect(mocks.save).toHaveBeenCalledWith(undefined);
    expect(mocks.revoke).toHaveBeenCalledTimes(1);
  });
  it('a failed role write must not keep the session: it is cleared anyway, and the server is still told', async () => {
    mocks.remember.mockRejectedValue(new Error('putLocal failed'));
    const { signOut } = await import('../../src/auth/signout-flow');
    await signOut(s);
    expect(mocks.save).toHaveBeenCalledWith(undefined);
    expect(mocks.revoke).toHaveBeenCalledTimes(1);
  });
  it('the «server may still be open» flag is stored before the call and removed only when the server closed the session', async () => {
    const { signOut } = await import('../../src/auth/signout-flow');
    await signOut(s);
    expect(mocks.flag.mock.calls.map((c) => c[0])).toEqual([true, false]);
    mocks.flag.mockClear(); mocks.revoke.mockResolvedValue('not-reached');
    await signOut(s);
    expect(mocks.flag.mock.calls.map((c) => c[0])).toEqual([true]);      // stays on the phone: a reload must not hide it
    mocks.flag.mockClear(); mocks.revoke.mockRejectedValue(new Error('chunk'));
    await signOut(s);
    expect(mocks.flag.mock.calls.map((c) => c[0])).toEqual([true]);
  });
});
