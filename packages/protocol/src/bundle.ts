import type { JourneyData } from './journey';
import type { Settings } from './settings';

/**
 * The site bundle: everything StepHook publishes for one site and environment, in one file. It is
 * data only. A page loads it by its site key, checks its signatures, and runs the journeys in it.
 */
export interface SiteBundle {
  $schema?: string;
  /** The site key the bundle was published for. A page uses no bundle made for another key. */
  site: string;
  environment: string;
  /**
   * The number of the release. It only goes up, and a page never goes back to a lower one, so
   * putting older content back is a new release with a higher number.
   */
  version: number;
  /** Names the content, whatever the release: the same journeys and settings have the same hash. */
  configHash: string;
  publishedAt: string;
  /** The hosts the site runs on. */
  allowedHosts?: string[];
  /** Where pages send their events. */
  ingest?: string;
  journeys: JourneyData[];
  catalogs: Catalog[];
  briefs: Brief[];
  settings: Settings;
  killed: Killed;
}

/**
 * StepHook's global flag, served beside every site's bundle as `flags.json`. It can only stop, so it
 * is not signed: a page that can't read it uses the last answer it saw.
 */
export interface Flags {
  /** Stops every journey on every site. */
  killed: boolean;
}

/** What is stopped at once, whatever the settings say. */
export interface Killed {
  /** Stops every journey on the site. */
  site: boolean;
  /** The ids of the journeys that are stopped. */
  journeys: string[];
}

/**
 * A page of the site that lists things an agent can choose from, such as its services. Each row
 * carries the marker `key`, and its public id in `data-stephook-value`.
 */
export interface Catalog {
  id: string;
  /** A path on the site. `{name}` stands for a value the reader supplies, as in `/search?q={q}`. */
  url: string;
  /** The `data-stephook-key` of each row. */
  key: string;
}

/** A page that tells an agent how to do tasks on the site: the journeys it names, in order. */
export interface Brief {
  slug: string;
  title: string;
  summary: string;
  /** Journey ids. */
  journeys: string[];
}

/** A site bundle as it is served: the exact bytes that were signed, and their signatures. */
export interface SignedBundle {
  /** The bundle's bytes, in base64url. */
  payload: string;
  signatures: BundleSignature[];
}

export interface BundleSignature {
  /** `ES256` and `ML-DSA-65` today. A page ignores an algorithm it has no key for, so a file can gain another. */
  alg: string;
  /** Names the key that signed. */
  kid: string;
  /** In base64url. For ES256, the 64 bytes `r || s`, not DER. */
  sig: string;
}
