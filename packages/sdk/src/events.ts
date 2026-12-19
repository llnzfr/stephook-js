import type { EventEnvelope, EventMap, EventType } from '@stephook/protocol';

/** An event as a module emits it. The bus adds the time. */
export interface EventInput {
  type: string;
  journeyId?: string | undefined;
  [field: string]: unknown;
}

/** The events that may carry what was thrown, for a handler on the page only. */
type Thrower = 'sdk_error' | 'connection';

/**
 * An event of one type as a handler gets it. It is what StepHook receives, and where something
 * was thrown also `error`, which can hold anything and never leaves the page: StepHook receives
 * only its name, as `thrown`.
 */
export type EventOf<Type extends EventType> = Type extends Thrower
  ? EventMap[Type] & { error?: unknown }
  : EventMap[Type];

/** An event of any type, as a handler gets it. */
export type StephookEvent = { [Type in EventType]: EventOf<Type> }[EventType];

export type EventHandler<Type extends EventType = EventType> = (event: EventOf<Type>) => void;

/** An event as the bus sends it out: what a module emitted, and what every event carries. */
export interface SentEvent extends EventInput, Omit<EventEnvelope, 'type' | 'journeyId'> {}

/** What the bus adds to each event besides the time. A field that is `undefined` is left out. */
export type Stamp = (event: EventInput) => {
  [Field in keyof Omit<EventEnvelope, 'type' | 'at'>]: EventEnvelope[Field] | undefined;
};

type Handler = (event: SentEvent) => void;

/** What was thrown, as a name only: an error's message can quote what the person typed. */
const nameOf = (error: unknown) =>
  (error instanceof Error ? error.name : typeof error).slice(0, 64) || 'Error';

export interface EventBus {
  emit(event: EventInput): void;
  /** Subscribes to one type of event, or to all of them with `event`. */
  on(type: string, handler: Handler): () => void;
  /** Emits an `sdk_error`, once per error. */
  report(during: string, error: unknown, journeyId?: string): void;
  /** Runs `body`. An error in it is reported, and `undefined` returned. */
  guard<T>(during: string, body: () => T, journeyId?: string): T | undefined;
}

export function createEventBus(stamp: Stamp): EventBus {
  const subscriptions = new Set<{ type: string; handler: Handler; failed?: true }>();
  const reported = new WeakSet<object>();

  const emit = (input: EventInput) => {
    const event = {
      ...input,
      // The name is what is stored. What was thrown itself stays with the page's handlers.
      ...('error' in input && { thrown: nameOf(input.error) }),
      ...stamp(input),
      at: Date.now(),
    } as SentEvent;
    // An event says only what is known: no field is there with nothing in it.
    for (const field in event) if (event[field] === undefined) delete event[field];
    // A copy, so a handler that subscribes another doesn't have it called for this event.
    for (const subscription of [...subscriptions]) {
      if (subscription.type !== 'event' && subscription.type !== event.type) continue;
      try {
        subscription.handler(event);
      } catch (error) {
        // Once per handler: one that always throws would otherwise report every event, and its
        // own `sdk_error` without end.
        if (subscription.failed) continue;
        subscription.failed = true;
        report('on', error);
      }
    }
  };

  const report = (during: string, error: unknown, journeyId?: string) => {
    if (typeof error === 'object' && error !== null) {
      if (reported.has(error)) return;
      reported.add(error);
    }
    emit({ type: 'sdk_error', during, error, journeyId });
  };

  return {
    emit,
    report,
    on(type, handler) {
      const subscription = { type, handler };
      subscriptions.add(subscription);
      return () => void subscriptions.delete(subscription);
    },
    guard(during, body, journeyId) {
      try {
        return body();
      } catch (error) {
        report(during, error, journeyId);
        return undefined;
      }
    },
  };
}
