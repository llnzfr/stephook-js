import type { Driver } from './journey';

/** A journey's `id`: kebab-case, 2 to 63 characters, starting with a letter. Unique per site. */
export const journeyIdPattern = /^[a-z][a-z0-9-]{1,62}$/;

export function isJourneyId(value: string): boolean {
  return journeyIdPattern.test(value);
}

/**
 * The stable id of the tool a driver registers for a journey. A journey has one tool, so it is the
 * journey's id. A driver that needs several could add a suffix, such as `get-quote#2`.
 */
export function toolId(journeyId: string): string {
  return journeyId;
}

/**
 * The agent-facing name when neither the journey nor settings give one: `get-quote` becomes
 * `get_quote`. A label, never a key.
 */
export function defaultToolName(journeyId: string): string {
  return journeyId.replaceAll('-', '_');
}

/**
 * What every journey event says about where it came from. Stored history is keyed on `journeyId`,
 * which never changes; names and versions can.
 */
export interface JourneyEventIdentity {
  /** The journey's `id` in code. The only key. */
  journeyId: string;
  /** Hash of the compiled journey. */
  journeyVersion: string;
  /** `toolId(journeyId)`, when a driver offers the journey as a tool. */
  toolId?: string;
  /** The agent-facing name when the event happened. Display only. */
  toolName?: string;
  /** One random UUID per run. */
  runId: string;
  /** The current step: its `id`, or its marker or key. See `stepId`. */
  step: string;
  /** The driver that acted. Absent when the observer saw input that no driver made. */
  actor?: Driver;
  /** The experiment variant, or where the text came from: `settings` or `default`. */
  variant: string;
  /** `null` when running on the defaults in code. */
  settingsVersion: number | null;
}
