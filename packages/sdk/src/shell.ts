import {
  compileJourney,
  toJourneyData,
  type Adapter,
  type Journey,
  type JourneyData,
  type MachineDefinition,
} from '@stephook/protocol';
import type { Run } from './engine';
import {
  createEventBus,
  type EventHandler,
  type SdkErrorEvent,
  type SettingsRejectedEvent,
} from './events';
import { createResolver, type Resolver } from './resolver';
import type { AgentDriver, JourneyContext, ObserverContext, Parts } from './seams';
import type { SettingsClient, SettingsPublicKey } from './settings';

export interface InitOptions {
  /** Without one, and without `settingsUrl`, the SDK makes no network request. */
  siteKey?: string;
  /** Defaults to `production`. */
  environment?: string;
  journeys?: readonly Journey[];
  /** Where to fetch settings you host yourself. */
  settingsUrl?: string;
  /** The keys that sign the file at `settingsUrl`. Without them it need not be signed. */
  publicKeys?: readonly SettingsPublicKey[];
  /** For development: checks each journey before it runs, and logs errors and warnings to the console. */
  debug?: boolean;
}

export interface Stephook {
  /** Starts the SDK. Only the first call counts. */
  init(options?: InitOptions): void;
  /** Adds a journey, before or after `init`. Returns a function that removes it. */
  register(journey: Journey): () => void;
  /**
   * Calls `handler` for each event of a type, or for every event with `event`. Returns a function
   * that unsubscribes. Subscribe before `init` to hear what goes wrong in it.
   */
  on(type: 'sdk_error', handler: (event: SdkErrorEvent) => void): () => void;
  on(type: 'settings_rejected', handler: (event: SettingsRejectedEvent) => void): () => void;
  on(type: string, handler: EventHandler): () => void;
}

/** A journey while it is attached. */
interface Attachment {
  context: JourneyContext;
  listeners: Set<() => void>;
  run?: Run;
  tool?: Tool | undefined;
  /** The driver of each call in progress. */
  calls: Set<{ driver: Adapter }>;
}

/** A journey's place with its drivers. A new one is made each time, so a late driver can tell. */
interface Tool {
  name: string;
  drivers: Set<AgentDriver>;
}

interface Registered {
  journey: JourneyData;
  resolver: Resolver;
  /** `false` while debug mode is still checking it. */
  ready: boolean;
  machine?: MachineDefinition;
  attachment?: Attachment | undefined;
}

export function createStephook(parts: Parts): Stephook {
  const bus = createEventBus();
  const { guard, report } = bus;
  const registry = new Map<string, Registered>();
  const loading = new Map<Adapter, Promise<AgentDriver | undefined>>();
  let options: InitOptions | undefined;
  let settings: SettingsClient | undefined;
  /** The tool problems already reported: name clashes, and missing names or descriptions. */
  const clashes = new Set<string>();
  /** The driver acting on the page at this moment. */
  let actor: Adapter | undefined;
  let applying = false;
  let stale = false;

  const layers = {
    variant: (key: string) => guard('variant', () => parts.variant?.(key)),
    settings: () => guard('settings.get', () => settings?.get()),
  };

  /** Loads a driver once, however many journeys need it. */
  const load = (name: Adapter) => {
    let driver = loading.get(name);
    if (driver === undefined) {
      driver = Promise.resolve()
        .then(() => parts.drivers[name]?.())
        .catch((error: unknown) => {
          report(`${name}.load`, error);
          return undefined;
        });
      loading.set(name, driver);
    }
    return driver;
  };

  const notify = (entry: Registered) => {
    for (const listener of [...(entry.attachment?.listeners ?? [])]) {
      guard('subscribe', listener, entry.journey.id);
    }
  };

  const attach = (entry: Registered) => {
    const { journey, resolver } = entry;
    const { id } = journey;
    const listeners = new Set<() => void>();
    const context: JourneyContext = {
      confirmRequired: resolver.confirmRequired,
      emit: (event) => bus.emit({ ...event, journeyId: id }),
      subscribe(listener) {
        listeners.add(listener);
        return () => void listeners.delete(listener);
      },
    };
    const attachment: Attachment = { context, listeners, calls: new Set() };
    entry.attachment = attachment;

    const startRun = (snapshot?: ReturnType<Run['snapshot']>) =>
      guard(
        'engine.createMachine',
        () => {
          if (entry.attachment !== attachment) return undefined;
          entry.machine ??= compileJourney(journey);
          const run = parts.engine.createMachine(entry.machine, {
            report: (error) => report('engine', error, id),
            ...(snapshot && { snapshot }),
          });
          const previous = attachment.run;
          attachment.run = run;
          if (previous) guard('engine.stop', () => previous.stop(), id);
          notify(entry);
          return run;
        },
        id,
      );
    const observed: ObserverContext = {
      ...context,
      startRun,
      actor: () => actor,
      caller: () => [...attachment.calls][0]?.driver,
      report: (error) => report('observer', error, id),
    };
    guard('observer.attach', () => parts.observer?.attach(journey, observed), id);
  };

  const attachDrivers = (entry: Registered, attachment: Attachment, name: string) => {
    const { journey } = entry;
    const tool: Tool = { name, drivers: new Set() };
    attachment.tool = tool;
    for (const driverName of entry.resolver.expose().value) {
      void load(driverName).then((driver) => {
        // The journey may have been stopped, removed or renamed while the driver loaded.
        if (driver === undefined || entry.attachment?.tool !== tool) return;
        tool.drivers.add(driver);
        guard(
          `${driverName}.attach`,
          () =>
            driver.attach(journey, {
              ...attachment.context,
              toolName: name,
              toolDescription: () => entry.resolver.tool('description').value ?? '',
              run: () => attachment.run?.view,
              act(action) {
                const before = actor;
                actor = driverName;
                try {
                  action();
                } finally {
                  actor = before;
                }
              },
              startCall() {
                const call = { driver: driverName };
                attachment.calls.add(call);
                return () => void attachment.calls.delete(call);
              },
            }),
          journey.id,
        );
      });
    }
  };

  const detachDrivers = ({ attachment, journey }: Registered) => {
    const tool = attachment?.tool;
    if (attachment === undefined || tool === undefined) return;
    attachment.tool = undefined;
    for (const driver of tool.drivers) {
      guard(`${driver.name}.detach`, () => driver.detach(journey.id), journey.id);
    }
  };

  const detach = (entry: Registered) => {
    const { attachment, journey } = entry;
    if (attachment === undefined) return;
    attachment.listeners.clear();
    // Drivers first, so no agent can act on a journey that nothing observes.
    detachDrivers(entry);
    entry.attachment = undefined;
    guard('observer.detach', () => parts.observer?.detach(journey.id), journey.id);
    guard('engine.stop', () => attachment.run?.stop(), journey.id);
  };

  /** The tool name of each journey that gets one. A name goes to the first journey that has it. */
  const nameTools = (running: Registered[]) => {
    const owners = new Map<string, Registered>();
    const names = new Map<Registered, string>();
    for (const entry of running) {
      const { resolver } = entry;
      const expose = resolver.expose().value;
      if (expose.length === 0) continue;
      const { id } = entry.journey;
      const name = resolver.tool('name').value;
      const missing = [
        name === undefined && 'name',
        resolver.tool('description').value === undefined && 'description',
      ].filter(Boolean);
      if (name === undefined || missing.length > 0) {
        const unnamed = `missing ${id} ${missing.join(' ')}`;
        if (clashes.has(unnamed)) continue;
        clashes.add(unnamed);
        report(
          'tool',
          new Error(
            `The journey "${id}" is exposed to ${expose.join(', ')}, but has no tool ` +
              `${missing.join(' or ')} in the journey or in settings, so agents are not offered it. ` +
              'Give it `tool: { name, description }`.',
          ),
          id,
        );
        continue;
      }
      const owner = owners.get(name)?.journey.id;
      if (owner === undefined) {
        owners.set(name, entry);
        names.set(entry, name);
        continue;
      }
      const clash = `${owner} ${id} ${name}`;
      if (clashes.has(clash)) continue;
      clashes.add(clash);
      report(
        'toolName',
        new Error(
          `The journeys "${owner}" and "${id}" have the same tool name, "${name}", so agents ` +
            `are not offered "${id}". Give one of them another name.`,
        ),
        id,
      );
    }
    return names;
  };

  /** Attaches and detaches journeys to match what is registered and what settings say. */
  const apply = () => {
    if (options === undefined) return;
    // A handler or a module may register a journey meanwhile: finish, then go again.
    stale = true;
    if (applying) return;
    applying = true;
    try {
      while (stale) {
        stale = false;
        const entries = [...registry.values()].filter(({ ready }) => ready);
        const running = entries.filter(({ resolver }) => !resolver.stopped());
        const names = nameTools(running);
        // Every name is given up before any is taken, so two journeys can swap theirs.
        for (const entry of entries) {
          if (!running.includes(entry)) detach(entry);
          else if (entry.attachment?.tool?.name !== names.get(entry)) detachDrivers(entry);
        }
        for (const entry of running) {
          if (registry.get(entry.journey.id) !== entry) continue;
          if (entry.attachment === undefined) attach(entry);
          const name = names.get(entry);
          if (name !== undefined && entry.attachment && entry.attachment.tool === undefined) {
            attachDrivers(entry, entry.attachment, name);
          }
        }
      }
    } finally {
      applying = false;
    }
  };

  /** Checks a journey in debug mode. The validator is its own chunk and never loads otherwise. */
  const check = async (entry: Registered) => {
    const { id } = entry.journey;
    try {
      const { validateJourney } = await import('@stephook/protocol/validate');
      const result = validateJourney(entry.journey);
      if (!result.ok) {
        const why = result.errors.map(({ path, message }) => `${path}: ${message}`).join('\n');
        throw new Error(`The journey "${id}" is not valid, so it does not run.\n${why}`);
      }
      for (const { message } of result.warnings) {
        console.warn(`[stephook] The journey "${id}": ${message}`);
      }
    } catch (error) {
      report('validate', error, id);
      if (registry.get(id) === entry) registry.delete(id);
      return;
    }
    if (registry.get(id) !== entry) return;
    entry.ready = true;
    apply();
  };

  const start = (entry: Registered) => {
    if (options === undefined) return;
    if (options.debug) {
      void check(entry);
      return;
    }
    entry.ready = true;
    apply();
  };

  const add = (input: Journey): (() => void) => {
    const entry = guard('register', () => {
      const journey = toJourneyData(input);
      if (registry.has(journey.id)) {
        throw new Error(`A journey with the id "${journey.id}" is already registered.`);
      }
      const added: Registered = {
        journey,
        resolver: createResolver(journey, layers),
        ready: false,
      };
      registry.set(journey.id, added);
      start(added);
      return added;
    });
    return () => {
      if (entry === undefined || registry.get(entry.journey.id) !== entry) return;
      registry.delete(entry.journey.id);
      detach(entry);
      // Its tool name is free again.
      apply();
    };
  };

  return {
    init(input = {}) {
      guard('init', () => {
        if (parts.hasPage?.() === false) return;
        if (options !== undefined) {
          if (options.debug)
            console.warn('[stephook] init was already called. Ignoring this call.');
          return;
        }
        options = { ...input };
        const { siteKey, settingsUrl, journeys = [], debug } = options;
        if (debug) {
          bus.on('sdk_error', ({ during, error }) => console.error(`[stephook] ${during}:`, error));
        }
        if (siteKey !== undefined || settingsUrl !== undefined) {
          guard('settings', () => {
            settings = parts.createSettings({
              siteKey,
              settingsUrl,
              environment: input.environment,
              publicKeys: input.publicKeys,
              onRejected: (reason) => bus.emit({ type: 'settings_rejected', reason }),
              report: (error) => report('settings', error),
            });
            settings.subscribe(() => {
              apply();
              for (const entry of [...registry.values()]) notify(entry);
            });
          });
        }
        for (const entry of [...registry.values()]) start(entry);
        for (const journey of journeys) add(journey);
        // Last, so the page starts on the saved copy and a fetched file changes it.
        if (settings) void settings.refresh();
      });
    },
    register: add,
    on: (type: string, handler: (event: never) => void) => bus.on(type, handler as EventHandler),
  };
}
