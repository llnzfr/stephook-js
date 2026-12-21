import type { AgentClass } from './event';
import type { Adapter } from './journey';

/**
 * A site's settings: what a product team changes about its journeys without changing their steps.
 * They are data only, and travel in the site bundle with the journeys they change.
 */
export interface Settings {
  /**
   * How the site's links to journeys are written. `fragment` (the default) is
   * `/book#sh.journey=…`. `hash-route`, for a site that routes with `#`, is
   * `/#/book?sh.journey=…`. A page reads both: this only decides which one guidance for agents shows.
   */
  links?: LinkShape;
  /** By journey id. A journey that isn't listed runs as it is written. */
  journeys: Record<string, JourneySettings>;
}

export const linkShapes = ['fragment', 'hash-route'] as const;

export type LinkShape = (typeof linkShapes)[number];

export interface JourneySettings {
  /** `false` switches the journey off. */
  enabled?: boolean;
  /** Replaces the journey's `expose`. */
  expose?: readonly Adapter[];
  /** Replaces either field of the journey's `tool`. The only text settings can change. */
  tool?: { name?: string; description?: string };
  /** By step id: whether the user must confirm. */
  confirm?: Record<string, { required?: boolean }>;
  /**
   * Other descriptions of the journey's tool, by variant id, for a targeting rule to give. A
   * variant changes the description only: the tool's name stays the same for every visitor.
   */
  variants?: Record<string, { description: string }>;
  /**
   * Who agents' ways in offer the journey to, in order: the first rule that matches the visitor
   * decides, and with none `enabled` does. Kill switches come first and no rule overrides them.
   * The observer records runs whatever a rule says.
   */
  targeting?: readonly TargetingRule[];
}

/** One targeting rule. Who the visitor is taken to be is an estimate: see `AgentClass`. */
export interface TargetingRule {
  /** Unique in the journey's rules. Events of a visit it matched carry it as `rule`. */
  id: string;
  /** The class of visitor it matches. */
  agent: AgentClass;
  /** For `signed` and `declared`: matches only the agent with this name. */
  name?: string;
  /** Whether the journey is offered to the visitors it matches. */
  enabled: boolean;
  /** The variant whose description they read. */
  variant?: string;
}
