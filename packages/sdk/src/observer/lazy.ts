import type { JourneyData } from '@stephook/protocol';
import type { Observer, ObserverContext } from '../seams';

export interface LazyObserver extends Observer {
  /** Settles once the observer is listening. Rejects if it could not load. */
  ready(): Promise<void>;
}

/** Loads the observer, as its own chunk, when the first journey is attached. */
export function lazyObserver(load: () => Promise<Observer>): LazyObserver {
  const waiting = new Map<string, [JourneyData, ObserverContext]>();
  let observer: Observer | undefined;
  let loading: Promise<void> | undefined;

  const start = async () => {
    const loaded = await load();
    for (const [journey, context] of waiting.values()) {
      try {
        loaded.attach(journey, context);
      } catch (error) {
        context.report(error);
      }
    }
    waiting.clear();
    observer = loaded;
  };
  const ready = () => (loading ??= start());

  return {
    ready,
    attach(journey, context) {
      if (observer) return observer.attach(journey, context);
      waiting.set(journey.id, [journey, context]);
      ready().catch((error: unknown) => context.report(error));
    },
    detach(id) {
      waiting.delete(id);
      observer?.detach(id);
    },
  };
}
