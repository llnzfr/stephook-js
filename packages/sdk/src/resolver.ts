import {
  listKeys,
  stepId,
  toolNameOf,
  walkSteps,
  type JourneyData,
  type Settings,
} from '@stephook/protocol';
import { isStopped } from './settings';

/** A value, and the layer it came from, for events. */
export interface Resolved<T> {
  value: T;
  source: 'variant' | 'settings' | 'default';
}

export interface Resolver {
  /** An agent-facing text: the visit's variant, then settings, then the journey's own. */
  resolve(key: string): Resolved<string | undefined>;
  confirmRequired(stepId: string): Resolved<boolean>;
  /** What agents call the journey's tool by: settings, then the journey's own, then its id with `_` for `-`. */
  toolName(): Resolved<string>;
  /** Whether settings stop the journey, or the whole site. */
  stopped(): boolean;
}

export interface Layers {
  variant: (key: string) => string | undefined;
  settings: () => Settings | undefined;
}

/** Reads an own property: a journey may be called `constructor`. */
const own = <T>(record: Record<string, T> | undefined, key: string): T | undefined =>
  record && Object.hasOwn(record, key) ? record[key] : undefined;

/** Every lever of one journey. The observer and the drivers read levers only through this. */
export function createResolver(journey: JourneyData, layers: Layers): Resolver {
  const texts = new Map(listKeys(journey).map((key) => [key.key, key.default]));
  const confirms = new Map<string, boolean>();
  for (const step of walkSteps(journey.steps)) {
    if (step.confirm !== undefined) confirms.set(stepId(step), step.required ?? true);
  }
  const settings = () => own(layers.settings()?.journeys, journey.id);

  return {
    resolve(key) {
      const variant = layers.variant(key);
      if (variant !== undefined) return { value: variant, source: 'variant' };
      const set = own(settings()?.text, key);
      if (set !== undefined) return { value: set, source: 'settings' };
      return { value: texts.get(key), source: 'default' };
    },
    confirmRequired(step) {
      const set = own(settings()?.confirm, step)?.required;
      if (set !== undefined) return { value: set, source: 'settings' };
      // A step the journey doesn't have: asking is the safe answer.
      return { value: confirms.get(step) ?? true, source: 'default' };
    },
    toolName() {
      const set = settings()?.toolName;
      if (set !== undefined) return { value: set, source: 'settings' };
      return { value: toolNameOf(journey), source: 'default' };
    },
    stopped: () => isStopped(layers.settings(), journey.id),
  };
}
