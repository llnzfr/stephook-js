/**
 * The seams between the shell and the modules that plug into it. Internal: none of this is public
 * API. The shell owns the order things happen in and catches what a module throws.
 */
import type { Adapter, JourneyData, PerformChannel, RunChannel } from '@stephook/protocol';
import type { JourneyEngine, Run, RunSnapshot, RunView } from './engine';
import type { EventInput } from './events';
import type { CallResult } from './perform/result';
import type { Resolved } from './resolver';
import type { SettingsClient, SettingsOptions } from './settings';

/** What the observer and the drivers both get for one journey. */
export interface JourneyContext {
  /**
   * Whether the person must confirm at a `confirm` step: settings, then the journey's own. During
   * a run, as it was when the run started.
   */
  confirmRequired(stepId: string): Resolved<boolean>;
  emit(event: EventInput): void;
  /** Called when settings change or a run starts, until the journey is detached. */
  subscribe(listener: () => void): () => void;
}

/**
 * What a run keeps from its start to its end, on every page it crosses: what drives it, and the
 * settings it started on, so a change of settings never reaches a run half-way.
 */
export interface RunKeep {
  channel: RunChannel;
  /** The version of the settings the run started on. `null` with none. */
  settings: number | null;
  /** Whether each step's confirmation was required when the run started, by step id. */
  confirm: Record<string, Resolved<boolean>>;
}

export interface ObserverContext extends JourneyContext {
  /**
   * Starts a run, and stops the journey's previous one. `undefined` if it could not start. With a
   * snapshot and what the run kept, it goes on with a run from the page before.
   */
  startRun(snapshot?: RunSnapshot, keep?: RunKeep): Run | undefined;
  /** What the journey's run keeps. Save it with the run. */
  keep(): RunKeep;
  /**
   * The channel whose action the page is handling right now, on any journey. Only right inside a
   * DOM event listener: read it there, and put it on the step event.
   */
  actor(): PerformChannel | undefined;
  /** The channel with a call in progress on this journey, which gets the `read` values. */
  caller(): PerformChannel | undefined;
  /** What drives the journey's run: the first call that joined it, or `page` when none has. */
  channel(): RunChannel;
  /** Reports an error of the observer's own, such as one in a DOM listener. */
  report(error: unknown): void;
}

/** What the code that performs a journey gets for one call. */
export interface PerformContext extends JourneyContext {
  /** The journey's latest run, read-only: only the observer changes a run. */
  run(): RunView | undefined;
  /** Runs one synchronous action on the page, such as a click, so the observer knows who acted. */
  act(action: () => void): void;
  /** Says a caller is waiting for the journey's results. Returns a function that ends the call. */
  startCall(): () => void;
}

export interface PerformRequest {
  journey: JourneyData;
  context: PerformContext;
  signal: AbortSignal;
  /** `wait` until the user has answered, or `return` and say the run is waiting for them. */
  atConfirm: 'wait' | 'return';
  /** How the caller names the journey: an adapter's tool name. */
  name?: string | undefined;
}

/** Does a journey's steps on the page, for any channel. One call per journey at a time. */
export interface Performer {
  perform(request: PerformRequest, input: unknown): Promise<CallResult>;
}

export interface DriverContext extends JourneyContext {
  /** Unique among the attached journeys. If it changes, the journey is detached and attached. */
  readonly toolName: string;
  /** What agents read about the tool: the visit's variant, then settings, then the journey's own. */
  toolDescription(): string;
  /**
   * Performs the journey for one call of its tool. It returns at a confirmation, which only the
   * user answers, and never rejects.
   */
  perform(input: unknown, signal: AbortSignal): Promise<CallResult>;
}

/** Turns what happens on the page into step events, whoever acts. Attached to every journey. */
export interface Observer {
  attach(journey: JourneyData, context: ObserverContext): void;
  detach(journeyId: string): void;
}

/** An agent's way in, such as WebMCP. Attached to the journeys whose `expose` lists it. */
export interface AgentDriver {
  readonly name: Adapter;
  attach(journey: JourneyData, context: DriverContext): void;
  detach(journeyId: string): void;
}

/** The modules a shell runs with. */
export interface Parts {
  engine: JourneyEngine;
  /** Without one, journeys are attached to their drivers only. */
  observer?: Observer;
  /** Each is loaded the first time a journey needs it, as its own chunk. */
  drivers: Partial<Record<Adapter, () => Promise<AgentDriver>>>;
  /** Loaded the first time a journey is performed, as its own chunk. */
  performer?: () => Promise<Performer>;
  /** Called only with a site key or a settings URL, so without them nothing is fetched. */
  createSettings: (options: SettingsOptions) => SettingsClient;
  /** This visit's experiment variant of a tool's text, by `<journey id>.tool.name` or `.description`. */
  variant?: (key: string) => string | undefined;
  /** `false` where there is no page, such as on a server: `init` then does nothing. */
  hasPage?: () => boolean;
}
