import type { Adapter } from './journey';

/**
 * The settings file: what a product team changes without a release. It is data only, for one site
 * and environment, and the format is open, so a site can host its own.
 */
export interface Settings {
  $schema?: string;
  site: string;
  environment: string;
  /** Only goes up. A page never goes back to a lower one. */
  version: number;
  publishedAt: string;
  /** Stops every journey on the site. */
  paused?: boolean;
  /**
   * How the site's links to journeys are written. `fragment` (the default) is
   * `/book#sh.journey=…`. `hash-route`, for a site that routes with `#`, is
   * `/#/book?sh.journey=…`. A page reads both: this only decides which one guidance for agents shows.
   */
  links?: LinkShape;
  /** By journey id. A journey that isn't listed runs on its defaults in code. */
  journeys: Record<string, JourneySettings>;
}

export const linkShapes = ['fragment', 'hash-route'] as const;

export type LinkShape = (typeof linkShapes)[number];

export interface JourneySettings {
  /** `false` stops the journey. */
  enabled?: boolean;
  /** Replaces the journey's `expose`. */
  expose?: readonly Adapter[];
  /** Replaces either field of the journey's `tool`. The only text settings can change. */
  tool?: { name?: string; description?: string };
  /** By step id: whether the user must confirm. */
  confirm?: Record<string, { required?: boolean }>;
}

/** A settings file as it is served: the exact bytes that were signed, and their signatures. */
export interface SignedSettings {
  /** The settings file's bytes, in base64url. */
  payload: string;
  signatures: SettingsSignature[];
}

export interface SettingsSignature {
  /** `ES256` and `ML-DSA-65` today. A page ignores an algorithm it has no key for, so a file can gain another. */
  alg: string;
  /** Names the key that signed. */
  kid: string;
  /** In base64url. For ES256, the 64 bytes `r || s`, not DER. */
  sig: string;
}
