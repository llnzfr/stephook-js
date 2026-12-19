import { readFileSync } from 'node:fs';
import type { JourneyData, SignedBundle, SiteBundle } from '@stephook/protocol';

/**
 * Where the helper learns what a journey's steps are, so that it knows which step is a `confirm`:
 * the journeys themselves, a site bundle, a signed bundle as `stephook pull` leaves it, or the path
 * of a file holding either. Nothing is fetched, and a signature is not checked: this is test data.
 */
export type JourneysSource = readonly JourneyData[] | SiteBundle | SignedBundle | string;

function isSigned(value: unknown): value is SignedBundle {
  return typeof value === 'object' && value !== null && 'payload' in value && 'signatures' in value;
}

/** The journeys a source holds. */
export function journeysFrom(source: JourneysSource): JourneyData[] {
  let value: unknown = source;
  if (typeof value === 'string') {
    try {
      value = JSON.parse(readFileSync(value, 'utf8'));
    } catch (error) {
      throw new Error(
        `Could not read journeys from "${source as string}": ${(error as Error).message}`,
        { cause: error },
      );
    }
  }
  if (isSigned(value)) {
    value = JSON.parse(Buffer.from((value as SignedBundle).payload, 'base64url').toString('utf8'));
  }
  if (Array.isArray(value)) return value as JourneyData[];
  const journeys = (value as { journeys?: unknown } | null)?.journeys;
  if (Array.isArray(journeys)) return journeys as JourneyData[];
  throw new Error(
    'Journeys must be an array of journeys, a site bundle or a signed bundle, or the path of a file with one of them.',
  );
}
