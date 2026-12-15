import { z } from 'zod';
import { listKeys } from '../keys';
import type { Journey } from '../journey';
import type { Settings } from '../settings';
import { stepId, walkSteps } from '../walk';
import type { ValidationError } from './rules';
import { JOURNEY_ID, keyedText, NAME, registry, toPublished } from './schema';

export const SETTINGS_SCHEMA_ID = 'https://stephook.com/schemas/settings/v0.json';

function described<T extends z.ZodType>(schema: T, description: string): T {
  registry.add(schema, { description });
  return schema;
}

/** The schema of a settings file. `settings.v0.json` is generated from it. */
export const settingsSchema = z.strictObject({
  $schema: z.string().optional(),
  site: described(z.string().min(1), "The site's key."),
  environment: z.string().min(1),
  version: described(z.int().positive(), 'Only goes up.'),
  publishedAt: z.iso.datetime(),
  paused: described(z.boolean(), 'Stops every journey on the site.').optional(),
  journeys: described(
    z.record(
      z.string().regex(JOURNEY_ID),
      z.strictObject({
        enabled: described(z.boolean(), 'false stops the journey.').optional(),
        text: described(
          z.record(z.string(), keyedText),
          'Replaces the text in code, by key.',
        ).optional(),
        confirm: described(
          z.record(z.string().regex(NAME), z.strictObject({ required: z.boolean().optional() })),
          'By step id: whether the person must confirm.',
        ).optional(),
      }),
    ),
    'By journey id.',
  ),
});

export function buildSettingsJsonSchema(): Record<string, unknown> {
  return toPublished(settingsSchema, SETTINGS_SCHEMA_ID, 'StepHook settings');
}

export interface SettingsValidation {
  ok: boolean;
  errors: ValidationError[];
  /** The file is valid, but names something the given journeys don't have. */
  warnings: ValidationError[];
}

const TOOL_NAME = /^[A-Za-z0-9_.-]*$/;

const at = (path: readonly PropertyKey[]) =>
  path.reduce<string>((out, key) => {
    const part = String(key);
    return out + (/^[A-Za-z_$][\w$-]*$/.test(part) ? `.${part}` : `[${JSON.stringify(part)}]`);
  }, '$');

function explain(issue: z.core.$ZodIssue): ValidationError {
  const path = at(issue.path);
  if (issue.code === 'unrecognized_keys') {
    return { path, message: `Unknown field: ${issue.keys.map((key) => `"${key}"`).join(', ')}.` };
  }
  if (issue.code === 'invalid_key') {
    return { path, message: 'Use lowercase letters, numbers and hyphens, starting with a letter.' };
  }
  if (issue.path.at(-1) === 'version') return { path, message: 'Use a positive whole number.' };
  if (issue.path.length === 4 && issue.path[2] === 'text') {
    return { path, message: 'Use a string of text.' };
  }
  return { path, message: `${issue.message}.` };
}

/** What is wrong with one text, going by what its key names. */
function checkText(journey: string, key: string, text: string): string[] {
  const field = key.slice(key.lastIndexOf('.') + 1);
  const limit = field === 'title' ? 64 : field === 'text' ? 280 : 1024;
  const problems: string[] = [];
  if (text.length > limit) {
    problems.push(`Use at most ${limit} characters, not ${text.length}.`);
  }
  // A journey's title can become its tool's name. An argument's title is only a label.
  if (key === `${journey}.title` && !TOOL_NAME.test(text)) {
    problems.push('Use letters, numbers, "_", "." and "-" only: a title can become a tool name.');
  }
  return problems;
}

/**
 * Checks a settings file. With `journeys`, it also warns about what they don't have: the code may
 * not be deployed yet, so that is not an error. For tools and tests: a page uses a smaller check.
 */
export function validateSettings(
  value: unknown,
  { journeys }: { journeys?: readonly Journey[] } = {},
): SettingsValidation {
  const result = settingsSchema.safeParse(value);
  if (!result.success) {
    return { ok: false, errors: result.error.issues.map(explain), warnings: [] };
  }
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  const known = journeys && new Map(journeys.map((journey) => [journey.id, journey]));

  for (const [id, settings] of Object.entries((result.data as Settings).journeys)) {
    const texts = Object.entries(settings.text ?? {});
    for (const [key, text] of texts) {
      for (const message of checkText(id, key, text)) {
        errors.push({ path: at(['journeys', id, 'text', key]), message });
      }
    }
    if (!known) continue;

    const journey = known.get(id);
    if (!journey) {
      warnings.push({ path: at(['journeys', id]), message: `No journey has the id "${id}".` });
      continue;
    }
    const keys = new Set(listKeys(journey).map(({ key }) => key));
    for (const [key] of texts) {
      if (keys.has(key)) continue;
      warnings.push({
        path: at(['journeys', id, 'text', key]),
        message: `The journey "${id}" has no text with the key "${key}".`,
      });
    }
    const confirms = new Set(
      [...walkSteps(journey.steps)].filter((step) => step.confirm !== undefined).map(stepId),
    );
    for (const step of Object.keys(settings.confirm ?? {})) {
      if (confirms.has(step)) continue;
      warnings.push({
        path: at(['journeys', id, 'confirm', step]),
        message: `The journey "${id}" has no confirm step with the id "${step}".`,
      });
    }
  }
  return { ok: errors.length === 0, errors, warnings };
}
