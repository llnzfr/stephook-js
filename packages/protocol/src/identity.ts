import type { Driver, Journey } from './journey';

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

/** A tool's name: letters, digits and underscores, starting with a letter, at most 64. */
export const toolNamePattern = /^[a-zA-Z][a-zA-Z0-9_]{0,63}$/;

/**
 * The tool name of a journey that doesn't set `toolName`: `get-quote` becomes `get_quote`. Made
 * from the id, never from the title, so rewording a title can't rename a tool.
 */
export function defaultToolName(journeyId: string): string {
  return journeyId.replaceAll('-', '_');
}

/** The name agents call the journey's tool by. A label, never a key: it can change, the id can't. */
export function toolNameOf(journey: Pick<Journey, 'id' | 'toolName'>): string {
  return journey.toolName ?? defaultToolName(journey.id);
}

/**
 * What every journey event says about where it came from. Stored history is keyed on `journeyId`,
 * which never changes; names and versions can.
 */
export interface JourneyEventIdentity {
  /** The journey's `id` in code. The only key. */
  journeyId: string;
  /** Names the version of the journey: `hashJourney`, and the compiled machine's `hash`. */
  journeyVersion: string;
  /** `toolId(journeyId)`, when a driver offers the journey as a tool. */
  toolId?: string;
  /** The tool's name when the event happened. Display only. */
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
