import type { Intent } from './intent';

/**
 * The version of the event format. It goes up when a field's meaning changes or a field goes, and
 * whoever stores events refuses a version it does not know.
 */
export const EVENT_SCHEMA_VERSION = 1;

/**
 * Where the site bundle in use came from when the event happened: StepHook on this page, the copy
 * saved on an earlier page, a local file in development, or none.
 */
export const bundleSources = ['stephook', 'saved', 'local', 'defaults'] as const;

export type BundleSource = (typeof bundleSources)[number];

/** How the SDK got onto the page: bundled from npm, or the script tag. */
export const installs = ['npm', 'script'] as const;

export type Install = (typeof installs)[number];

/**
 * What every event carries, whatever its type. No field holds a value a person typed or the page
 * showed. When and where an event was received is added by whoever stores it, never by the page.
 */
export interface EventEnvelope {
  schemaVersion: number;
  /** Random, one per event, so that an event sent twice is counted once. */
  eventId: string;
  type: string;
  /** When it happened by the page's clock, in ms since the epoch. For order within a run only. */
  at: number;
  /** The site key, when the page has one. */
  site?: string;
  /** The hash of the bundle's content, and the number of its release, when one is in use. */
  configHash?: string;
  bundleVersion?: number;
  source: BundleSource;
  sdkVersion: string;
  install: Install;
  /** The page's own analytics ids, when its code gives them, to join results with its analytics. */
  sessionId?: string;
  personId?: string;
  /** On an event about a journey. */
  journeyId?: string;
  intent?: Intent;
}

/** What a page sends: up to `BATCH_MAX_EVENTS` events in at most `BATCH_MAX_BYTES` of JSON. */
export interface EventBatch {
  events: EventEnvelope[];
}

export const BATCH_MAX_EVENTS = 50;

export const BATCH_MAX_BYTES = 32 * 1024;
