/**
 * StepHook's own statechart interpreter. It runs the one shape `compileJourney` makes: flat
 * states, one timer per state, and final states. No parallel or history states. It never throws
 * into the page: an error is reported once and ends the run.
 */
import {
  coerceRead,
  MACHINE_FORMAT,
  type Driver,
  type MachineDefinition,
  type MachineState,
  type StepErrorKind,
  type StepEvent,
  type StepState,
} from '@stephook/protocol';

/** The step error that ended a run as `failed`. Never the site's message. */
export interface RunError {
  kind: StepErrorKind;
  /** The marker of the step that failed. A `branch` or `takeOver` has none. */
  marker?: string;
  /** The error was the interpreter's own, not the page's. What was thrown went to `report`. */
  internal?: true;
}

export interface RunContext {
  /** The `read` values, by step id. */
  results: Record<string, unknown>;
  /** The goal response's `report` fields. */
  report?: Record<string, unknown>;
  /** The driver that performed the latest step event. Absent when no driver did. */
  actor?: Driver;
  /**
   * The site refused the input of the current step, with the site's own message. For the driver
   * to return to the agent. Cleared as soon as the run moves, so a finished run never has it.
   */
  rejected?: { message: string };
  /** The `takeOver` step that gave the person control. */
  handedOver?: string;
  /** The step a finished run ended at. Absent when the steps were done. */
  step?: string;
  error?: RunError;
}

export interface RunSnapshot {
  /** The format and the journey version of the machine the run is on. */
  format: string;
  hash: string;
  /** The current state: a step id, a waiting state, or an outcome once the run is done. */
  value: string;
  /** `done` once the run has reached an outcome; `stopped` after `stop()`. */
  status: 'active' | 'done' | 'stopped';
  context: RunContext;
  /** When the run entered the current state, in ms since the epoch. Timers resume from it. */
  enteredAt: number;
}

export type RunListener = (snapshot: RunSnapshot) => void;

/** What a driver gets: it paces itself by the run's state and has no way to change it. */
export interface RunView {
  snapshot(): RunSnapshot;
  /**
   * Called each time the run enters a state, a rejected step's own included. Returns a function
   * that unsubscribes.
   */
  subscribe(listener: RunListener): () => void;
}

/** What the observer holds. It is the only one that sends events. */
export interface Run extends RunView {
  /** The same run, read-only. Hand this to a driver, never the run itself. */
  readonly view: RunView;
  send(event: StepEvent): void;
  /**
   * Continues a run from a snapshot of the same machine, with its timer's time left. Returns
   * `false`, and changes nothing, for a snapshot of another machine or version.
   */
  restore(snapshot: RunSnapshot): boolean;
  /** Clears the timer and ignores further events. */
  stop(): void;
}

export interface EngineOptions {
  /** Receives each error once. The SDK turns it into an `sdk_error` event. */
  report?: (error: unknown) => void;
  /** Starts the run from a snapshot instead of the first step. */
  snapshot?: RunSnapshot;
}

/** The seam the SDK calls, so another interpreter could stand in. */
export interface JourneyEngine {
  createMachine(definition: MachineDefinition, options?: EngineOptions): Run;
}

/** What an event adds to the context. `undefined` leaves a field out. */
type Added = { [Field in keyof RunContext]?: RunContext[Field] | undefined };

const clone = <T>(value: T): T => JSON.parse(JSON.stringify(value)) as T;

export function createMachine(definition: MachineDefinition, options: EngineOptions = {}): Run {
  const { format, hash } = definition;
  const listeners = new Set<RunListener>();
  let value = definition.initial;
  let status: RunSnapshot['status'] = 'active';
  let context: RunContext = { results: {} };
  let enteredAt = Date.now();
  let timer: ReturnType<typeof setTimeout> | undefined;

  const report = (error: unknown) => {
    try {
      (options.report ?? console.error)(error);
    } catch {
      // The reporter failed too. Nothing is left to tell.
    }
  };

  const snapshot = (): RunSnapshot => {
    const current = { format, hash, value, status, context, enteredAt };
    try {
      return clone(current);
    } catch (error) {
      report(error);
      return current;
    }
  };

  const notify = () => {
    for (const listener of listeners) {
      // A listener's error is its own: report it and tell the others.
      try {
        listener(snapshot());
      } catch (error) {
        report(error);
      }
    }
  };

  /** Runs `body`; an error in it is reported and ends the run as `failed`. */
  const safely = (body: () => void) => {
    try {
      body();
    } catch (error) {
      report(error);
      if (status !== 'active') return;
      clearTimeout(timer);
      context = { ...context, step: value, error: { kind: 'unexpected', internal: true } };
      delete context.rejected;
      value = 'failed';
      status = 'done';
      notify();
    }
  };

  const stateOf = (name: string): MachineState => {
    const state = definition.states[name];
    if (state === undefined) throw new Error(`The machine has no state "${name}".`);
    return state;
  };

  /** Starts the current state's timer, with `elapsed` ms of it already gone. */
  const arm = (elapsed: number) => {
    clearTimeout(timer);
    const state = stateOf(value);
    if (state.type === 'final') return;
    timer = setTimeout(
      () =>
        safely(() => {
          if (state.type === 'step') fail(state, 'timeout');
          else move(state.expired);
        }),
      Math.max(0, state.timeout - elapsed),
    );
  };

  const enter = (name: string) => {
    if (stateOf(name).type === 'final') status = 'done';
    value = name;
    enteredAt = Date.now();
    arm(0);
  };

  /** Enters a state, with what the event that led there adds to the context. */
  const move = (to: string, added: Added = {}) => {
    const next = { ...context, ...added } as RunContext;
    if (added.actor === undefined) delete next.actor;
    if (added.rejected === undefined) delete next.rejected;
    if (stateOf(to).type === 'final' && stateOf(value).type === 'step') next.step = value;
    enter(to);
    context = next;
    notify();
  };

  /** Takes a step's exit for an error: back to the step, or to the end of the run. */
  const fail = (state: StepState, kind: StepErrorKind, message = '', actor?: Driver) => {
    const to = state.errors[kind];
    move(
      to,
      to === value
        ? { actor, rejected: { message } }
        : { actor, error: { kind, ...(state.marker !== undefined && { marker: state.marker }) } },
    );
  };

  const handle = (event: StepEvent) => {
    const state = stateOf(value);
    const added: Added = { actor: 'actor' in event ? event.actor : undefined };

    if (event.type === 'error') {
      if (state.type !== 'step') return;
      return fail(state, event.kind, 'message' in event ? event.message : '', event.actor);
    }
    if (event.type === 'seen') {
      const match =
        state.type === 'step' && state.cases?.find(({ marker }) => event.markers.includes(marker));
      if (match) move(match.to, added);
      return;
    }

    const to =
      (state.type === 'final' ? undefined : state.on?.[event.type]) ?? definition.on[event.type];
    if (to === undefined) return;
    if (event.type === 'goal.met' && event.report !== undefined) added.report = event.report;
    if (event.type === 'done' && state.type === 'step') {
      if (state.kind === 'takeOver') added.handedOver = value;
      // Without a value the element only had to show: nobody is waiting for what it says.
      if (state.kind === 'read' && event.value !== undefined) {
        const read = coerceRead(event.value, state.schema);
        if (!read.ok) return fail(state, 'unexpected', '', event.actor);
        added.results = { ...context.results, [value]: read.value };
      }
    }
    move(to, added);
  };

  const restore = (saved: RunSnapshot): boolean => {
    if (saved.format !== format || saved.hash !== hash) return false;
    if (!Object.hasOwn(definition.states, saved.value)) return false;
    ({ value, status, enteredAt } = saved);
    context = clone(saved.context);
    clearTimeout(timer);
    if (status === 'active') arm(Date.now() - enteredAt);
    return true;
  };

  safely(() => {
    if (format !== MACHINE_FORMAT) {
      throw new Error(`This interpreter runs ${MACHINE_FORMAT}, not ${String(format)}.`);
    }
    if (options.snapshot === undefined || !restore(options.snapshot)) enter(value);
  });

  const view: RunView = Object.freeze({
    snapshot,
    subscribe(listener: RunListener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
  });

  return {
    ...view,
    view,
    send(event) {
      safely(() => {
        if (status !== 'active') return;
        // An event for a step the run has left (or not reached) is stale.
        if ('step' in event && event.step !== undefined && event.step !== value) return;
        handle(event);
      });
    },
    restore(saved) {
      let restored = false;
      safely(() => {
        restored = restore(saved);
      });
      return restored;
    },
    stop() {
      clearTimeout(timer);
      if (status === 'active') status = 'stopped';
    },
  };
}

export const engine: JourneyEngine = { createMachine };
