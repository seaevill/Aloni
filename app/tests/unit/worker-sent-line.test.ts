import { describe, expect, it } from 'vitest';
import { workerSentLine } from '../../src/sync/saved-where';

// hata-14: the worker's «saved, will be sent when there is signal» line must say what is TRUE: it shows only while the outbox still holds that record.
describe('the worker screen: sent or still waiting', () => {
  it('sync on and the record still waits in the outbox: «will be sent when there is signal»', () => {
    expect(workerSentLine({ connected: true, waiting: true })).toBe('sync.queuedSignal');
  });
  it('sync on and the server has taken the record: no line at all, never a false «will be sent»', () => {
    expect(workerSentLine({ connected: true, waiting: false })).toBeUndefined();
  });
  it('without a server the record is only on the phone: the calm older line stays, whatever the outbox says', () => {
    expect(workerSentLine({ connected: false, waiting: false })).toBe('worker.queued');
    expect(workerSentLine({ connected: false, waiting: true })).toBe('worker.queued');
  });
});
