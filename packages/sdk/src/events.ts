import type { EventEnvelope } from '@stephook/protocol';
import type { RejectReason } from './bundle';

/** An event as a module emits it. The bus adds the time. */
export interface EventInput {
  type: string;
  journeyId?: string;
  [field: string]: unknown;
}

/**
 * An event as a handler gets it, and as StepHook receives it: what every event carries, and the
 * fields of its type.
 */
export interface StephookEvent extends EventInput, EventEnvelope {
  journeyId?: string;
}

/** What the bus adds to each event besides the time. */
export type Stamp = (event: EventInput) => Omit<EventEnvelope, 'type' | 'at'>;

/** Something went wrong inside the SDK. The page carries on. */
export interface SdkErrorEvent extends StephookEvent {
  type: 'sdk_error';
  /** What the SDK was doing, such as `webmcp.attach`. */
  during: string;
  /**
   * What was thrown. It can hold anything: do not send it on without checking it. It never leaves
   * the page: StepHook receives only its name, as `errorKind`.
   */
  error: unknown;
}

/** A site bundle failed a check. The bundle in use stays. Once per reason. */
export interface SettingsRejectedEvent extends StephookEvent {
  type: 'settings_rejected';
  reason: RejectReason;
}

export type EventHandler = (event: StephookEvent) => void;

export interface EventBus {
  emit(event: EventInput): void;
  /** Subscribes to one type of event, or to all of them with `event`. */
  on(type: string, handler: EventHandler): () => void;
  /** Emits an `sdk_error`, once per error. */
  report(during: string, error: unknown, journeyId?: string): void;
  /** Runs `body`. An error in it is reported, and `undefined` returned. */
  guard<T>(during: string, body: () => T, journeyId?: string): T | undefined;
}

export function createEventBus(stamp: Stamp): EventBus {
  const subscriptions = new Set<{ type: string; handler: EventHandler; failed?: true }>();
  const reported = new WeakSet<object>();

  const emit = (input: EventInput) => {
    const event: StephookEvent = { ...input, ...stamp(input), at: Date.now() };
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
    emit({ type: 'sdk_error', during, error, ...(journeyId !== undefined && { journeyId }) });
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
