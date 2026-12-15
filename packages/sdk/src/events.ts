import type { RejectReason } from './settings';

/** An event as a module emits it. The bus adds the time. */
export interface EventInput {
  type: string;
  journeyId?: string;
  [field: string]: unknown;
}

/** An event as a handler gets it. The fields beyond these depend on the type. */
export interface StephookEvent extends EventInput {
  /** When it happened, in ms since the epoch. */
  at: number;
}

/** Something went wrong inside the SDK. The page carries on. */
export interface SdkErrorEvent extends StephookEvent {
  type: 'sdk_error';
  /** What the SDK was doing, such as `webmcp.attach`. */
  during: string;
  /** What was thrown. It can hold anything: do not send it on without checking it. */
  error: unknown;
}

/** A settings file failed a check. The settings in use stay. Once per reason. */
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

export function createEventBus(): EventBus {
  const subscriptions = new Set<{ type: string; handler: EventHandler; failed?: true }>();
  const reported = new WeakSet<object>();

  const emit = (input: EventInput) => {
    const event: StephookEvent = { ...input, at: Date.now() };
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
