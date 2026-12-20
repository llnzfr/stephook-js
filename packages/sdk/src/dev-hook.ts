import type { BundleSource, JourneyData, SiteBundle } from '@stephook/protocol';
import type { Resolver } from './resolver';

/**
 * Where the development overlay reads what the SDK holds. A symbol from the global registry, so
 * the overlay finds it on the SDK the page made without the SDK naming the overlay. Nothing in a
 * production bundle reads it.
 */
export const DEV = Symbol.for('stephook.dev');

export interface DevView {
  bundle: SiteBundle | undefined;
  source: BundleSource | undefined;
  journeys: { journey: JourneyData; resolver: Resolver; attached: boolean }[];
}
