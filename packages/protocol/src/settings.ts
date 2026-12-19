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
}
