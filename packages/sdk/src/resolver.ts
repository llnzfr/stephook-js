import {
  stepId,
  walkSteps,
  type Adapter,
  type JourneyData,
  type SiteBundle,
} from '@stephook/protocol';
import { isStopped } from './bundle';

/** A value, and the layer it came from, for events. */
export interface Resolved<T> {
  value: T;
  source: 'variant' | 'settings' | 'default';
}

/** The only texts settings and experiments change: what agents read about the journey's tool. */
export type ToolText = 'name' | 'description';

export interface Resolver {
  /** The visit's variant, then settings, then the journey's own. `undefined` if none has one. */
  tool(field: ToolText): Resolved<string | undefined>;
  /** The adapters that offer the journey: settings, then the journey's own, else none. */
  expose(): Resolved<readonly Adapter[]>;
  confirmRequired(stepId: string): Resolved<boolean>;
  /** Whether the bundle stops the journey or the whole site, or everything is stopped. */
  stopped(): boolean;
}

export interface Layers {
  /** This visit's experiment variant, by key: `<journey id>.tool.name` or `.tool.description`. */
  variant: (key: string) => string | undefined;
  /** The site bundle in use: its settings, and what it stops. */
  bundle: () => SiteBundle | undefined;
  /** Whether every journey is stopped, whatever the bundle says. */
  halted?: () => boolean | undefined;
}

/** Reads an own property: a journey may be called `constructor`. */
const own = <T>(record: Record<string, T> | undefined, key: string): T | undefined =>
  record && Object.hasOwn(record, key) ? record[key] : undefined;

/** Every lever of one journey. The observer and the adapters read levers only through this. */
export function createResolver(journey: JourneyData, layers: Layers): Resolver {
  const confirms = new Map<string, boolean>();
  for (const step of walkSteps(journey.steps)) {
    if (step.confirm !== undefined) confirms.set(stepId(step), step.required ?? true);
  }
  const settings = () => own(layers.bundle()?.settings.journeys, journey.id);

  return {
    tool(field) {
      const variant = layers.variant(`${journey.id}.tool.${field}`);
      if (variant !== undefined) return { value: variant, source: 'variant' };
      const set = settings()?.tool?.[field];
      if (set !== undefined) return { value: set, source: 'settings' };
      return { value: journey.tool?.[field], source: 'default' };
    },
    expose() {
      const set = settings()?.expose;
      if (set !== undefined) return { value: set, source: 'settings' };
      return { value: journey.expose ?? [], source: 'default' };
    },
    confirmRequired(step) {
      const set = own(settings()?.confirm, step)?.required;
      if (set !== undefined) return { value: set, source: 'settings' };
      // A step the journey doesn't have: asking is the safe answer.
      return { value: confirms.get(step) ?? true, source: 'default' };
    },
    stopped: () => !!layers.halted?.() || isStopped(layers.bundle(), journey.id),
  };
}
