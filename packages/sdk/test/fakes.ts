import {
  defineJourney,
  type JourneyData,
  type JourneySettings,
  type Settings,
} from '@stephook/protocol';
import { createMachine, type JourneyEngine, type Run } from '../src/engine';
import type {
  AgentDriver,
  DriverContext,
  Observer,
  ObserverContext,
  Parts,
  PerformRequest,
} from '../src/seams';
import type { SettingsClient } from '../src/settings';

/** A settings file, with the journeys given. */
export const file = (
  journeys: Record<string, JourneySettings> = {},
  rest: Partial<Settings> = {},
): Settings => ({
  site: 'sk_test',
  environment: 'production',
  version: 1,
  publishedAt: '2026-12-15T00:00:00Z',
  journeys,
  ...rest,
});

export const quote = defineJourney({
  id: 'get-quote',
  intent: 'check.quote',
  tool: { name: 'get_quote', description: 'Get a quote' },
  expose: ['webmcp'],
  goal: { start: { marker: 'form' }, done: { marker: 'price' } },
  steps: [
    { fill: 'zip', schema: { type: 'string', description: 'ZIP code' } },
    { confirm: 'share' },
    { confirm: 'remind', required: false },
  ],
});

/** Lets pending promises settle: a driver loads in a few microtasks. */
export const settle = () => new Promise((resolve) => setTimeout(resolve));

/** The real engine, keeping each run it starts. */
export function recordedEngine() {
  const runs: Run[] = [];
  const engine: JourneyEngine = {
    createMachine(definition, options) {
      const run = createMachine(definition, options);
      runs.push(run);
      return run;
    },
  };
  return { engine, runs };
}

/** Records what is attached, with each journey's context. */
export function fakeObserver(log: string[] = []) {
  const attached = new Map<string, ObserverContext>();
  const observer: Observer = {
    attach(journey: JourneyData, context) {
      log.push(`observer+${journey.id}`);
      attached.set(journey.id, context);
    },
    detach(id) {
      log.push(`observer-${id}`);
      attached.delete(id);
    },
  };
  return { observer, attached };
}

export function fakeDriver(log: string[] = [], names: string[] = []) {
  const attached = new Map<string, DriverContext>();
  const driver: AgentDriver = {
    name: 'webmcp',
    attach(journey, context) {
      log.push(`webmcp+${journey.id}`);
      names.push(context.toolName);
      attached.set(journey.id, context);
    },
    detach(id) {
      log.push(`webmcp-${id}`);
      attached.delete(id);
    },
  };
  return { driver, attached };
}

/** A settings client whose file the test sets: `saved` is there at once, as a saved copy is. */
export function fakeSettings(saved?: Settings) {
  let current = saved;
  const listeners = new Set<() => void>();
  const client: SettingsClient = {
    get: () => current,
    subscribe(listener) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    source: 'saved',
    get version() {
      return current?.version;
    },
    refresh: async () => {},
  };
  return {
    client,
    /** A fresh file arrives, or with `undefined` the settings are gone. */
    publish(next: Settings | undefined) {
      current = next;
      for (const listener of listeners) listener();
    },
  };
}

/** Every part faked, with `log` holding the order things were attached and detached in. */
export function fakes(saved?: Settings) {
  const log: string[] = [];
  const names: string[] = [];
  const { engine, runs } = recordedEngine();
  const { observer, attached: observed } = fakeObserver(log);
  const { driver, attached: driven } = fakeDriver(log, names);
  const { client, publish } = fakeSettings(saved);
  /** Each call that reached the code that performs, which here does nothing and never answers. */
  const performed: PerformRequest[] = [];
  const parts: Parts = {
    engine,
    observer,
    drivers: { webmcp: () => Promise.resolve(driver) },
    performer: async () => ({
      perform: (request) => {
        performed.push(request);
        return new Promise(() => {});
      },
    }),
    createSettings: () => client,
  };
  return { performed, parts, log, names, runs, observed, driven, driver, observer, publish };
}

/** A copy of `value` without the given fields. */
export function omit<T extends object, K extends keyof T>(value: T, ...keys: K[]): Omit<T, K> {
  const copy = { ...value };
  for (const key of keys) delete copy[key];
  return copy;
}
