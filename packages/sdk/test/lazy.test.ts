import { toJourneyData } from '@stephook/protocol';
import { describe, expect, it, vi } from 'vitest';
import { lazyObserver } from '../src/observer/lazy';
import type { ObserverContext } from '../src/seams';
import { fakeObserver, quote as journey } from './fakes';

const context = () => ({ report: vi.fn() }) as unknown as ObserverContext;
const quote = toJourneyData(journey);
const claim = { ...quote, id: 'file-claim' };

describe('the observer, loaded late', () => {
  it('loads once, with the journeys that are still attached', async () => {
    const { observer, attached } = fakeObserver();
    const load = vi.fn(async () => observer);
    const lazy = lazyObserver(load);
    expect(load).not.toHaveBeenCalled();
    lazy.attach(quote, context());
    lazy.attach(claim, context());
    lazy.detach('get-quote');
    await lazy.ready();
    expect([...attached.keys()]).toEqual(['file-claim']);
    lazy.attach(quote, context());
    lazy.detach('file-claim');
    expect([...attached.keys()]).toEqual(['get-quote']);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('reports when it can not load, so no adapter is attached either', async () => {
    const error = new Error('offline');
    const lazy = lazyObserver(() => Promise.reject(error));
    const each = context();
    lazy.attach(quote, each);
    await expect(lazy.ready()).rejects.toBe(error);
    expect(each.report).toHaveBeenCalledWith(error);
  });

  it('reports a journey it can not attach, and attaches the others', async () => {
    const { observer, attached } = fakeObserver();
    const boom = {
      ...observer,
      attach: (...args: Parameters<typeof observer.attach>) => {
        if (args[0].id === quote.id) throw new Error('boom');
        observer.attach(...args);
      },
    };
    const lazy = lazyObserver(async () => boom);
    const each = context();
    lazy.attach(quote, each);
    lazy.attach(claim, context());
    await lazy.ready();
    expect(each.report).toHaveBeenCalledTimes(1);
    expect([...attached.keys()]).toEqual(['file-claim']);
  });
});
