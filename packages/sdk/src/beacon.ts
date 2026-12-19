import { BATCH_MAX_BYTES, BATCH_MAX_EVENTS } from '@stephook/protocol';
import type { StephookEvent } from './events';

export interface Beacon {
  /** Takes an event to send. It leaves with the next batch. */
  add(event: StephookEvent): void;
  /** Sends what is waiting, if there is somewhere to send it. */
  flush(): void;
}

/** The most events kept while there is nowhere to send them yet. The oldest go first. */
const WAITING = 200;

/** What was thrown, as a name only: an error's message can quote what the person typed. */
const kindOf = (error: unknown) =>
  (error instanceof Error ? error.name : typeof error).slice(0, 64);

/** An event as it is sent: nothing raw that was thrown. */
function toWire(event: StephookEvent): Record<string, unknown> {
  if (!('error' in event)) return event;
  const { error, ...rest } = event;
  return { ...rest, thrown: kindOf(error) };
}

const size = (text: string) => new TextEncoder().encode(text).length;

/**
 * Sends events to StepHook in batches, when one fills and when the page is left. `target` is the
 * address the site's checked bundle names: until there is one, events wait and nothing is sent.
 * It never throws into the page, and it never asks twice.
 */
export function createBeacon(target: () => string | undefined): Beacon {
  let waiting: { text: string; bytes: number }[] = [];

  const flush = () => {
    try {
      const url = target();
      if (url === undefined || !url.startsWith('https://')) return;
      while (waiting.length > 0) {
        const batch: string[] = [];
        // The brackets and the name around the events.
        let bytes = 16;
        while (
          waiting.length > 0 &&
          batch.length < BATCH_MAX_EVENTS &&
          bytes + waiting[0]!.bytes + 1 <= BATCH_MAX_BYTES
        ) {
          const next = waiting.shift()!;
          batch.push(next.text);
          bytes += next.bytes + 1;
        }
        // One event too big to send alone: it goes, or it would block the rest for good.
        if (batch.length === 0) waiting.shift();
        // A string is sent as `text/plain`, which needs no preflight request.
        else navigator.sendBeacon(url, `{"events":[${batch.join(',')}]}`);
      }
    } catch {
      // Events that can't be sent are lost. The page carries on.
    }
  };

  const onHide = () => {
    if (document.visibilityState === 'hidden') flush();
  };
  addEventListener('pagehide', flush);
  // A page on a phone is often frozen without `pagehide`.
  document.addEventListener('visibilitychange', onHide);

  return {
    add(event) {
      try {
        const text = JSON.stringify(toWire(event));
        waiting.push({ text, bytes: size(text) });
        if (waiting.length > WAITING) waiting = waiting.slice(-WAITING);
        const bytes = waiting.reduce((sum, each) => sum + each.bytes + 1, 16);
        if (waiting.length >= BATCH_MAX_EVENTS || bytes >= BATCH_MAX_BYTES) flush();
      } catch {
        // An event that can't be written down is not sent.
      }
    },
    flush,
  };
}
