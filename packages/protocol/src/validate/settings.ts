import { z } from 'zod';
import type { Journey } from '../journey';
import { linkShapes, type Settings } from '../settings';
import { stepId, walkSteps } from '../walk';
import type { ValidationError } from './rules';
import { journeySchema, NAME, registry, toolDescription, toolName, toPublished } from './schema';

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
  links: described(
    z.enum(linkShapes),
    'How links to journeys are written: fragment (the default) or hash-route, for a site that routes with #.',
  ).optional(),
  journeys: described(
    z.record(
      journeySchema.shape.id,
      z.strictObject({
        enabled: described(z.boolean(), 'false stops the journey.').optional(),
        expose: journeySchema.shape.expose,
        tool: described(
          z.strictObject({ name: toolName.optional(), description: toolDescription.optional() }),
          "Replaces either field of the journey's tool. The only text settings change.",
        ).optional(),
        confirm: described(
          z.record(z.string().regex(NAME), z.strictObject({ required: z.boolean().optional() })),
          'By step id: whether the user must confirm.',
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

const at = (path: readonly PropertyKey[]) =>
  path.reduce<string>((out, key) => {
    if (typeof key === 'number') return `${out}[${key}]`;
    const part = String(key);
    return out + (/^[A-Za-z_$][\w$-]*$/.test(part) ? `.${part}` : `[${JSON.stringify(part)}]`);
  }, '$');

/** What to use instead of a field settings no longer have. */
const removedFields: Record<string, string> = {
  toolName: 'Settings have no `toolName`: use `tool.name`.',
  text: 'Settings change no text but `tool.name` and `tool.description`.',
};

function explain(issue: z.core.$ZodIssue): ValidationError {
  const path = at(issue.path);
  if (issue.code === 'unrecognized_keys') {
    const known = issue.path.length === 2 ? issue.keys.map((key) => removedFields[key]) : [];
    if (known.length > 0 && known.every((message) => message !== undefined)) {
      return { path, message: known.join(' ') };
    }
    return { path, message: `Unknown field: ${issue.keys.map((key) => `"${key}"`).join(', ')}.` };
  }
  if (issue.code === 'invalid_key') {
    return { path, message: 'Use lowercase letters, numbers and hyphens, starting with a letter.' };
  }
  if (issue.path.length === 4 && issue.path[2] === 'tool' && issue.path[3] === 'name') {
    return {
      path,
      message: 'Use up to 64 letters, numbers and underscores, starting with a letter.',
    };
  }
  if (issue.path.at(-1) === 'version') return { path, message: 'Use a positive whole number.' };
  if (issue.code === 'too_big' && issue.origin === 'string') {
    return { path, message: `Use at most ${String(issue.maximum)} characters.` };
  }
  if (issue.code === 'too_small' && issue.origin === 'string') {
    return { path, message: 'Use a string of text.' };
  }
  return { path, message: `${issue.message}.` };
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
  const warnings: ValidationError[] = [];
  const known = journeys && new Map(journeys.map((journey) => [journey.id, journey]));
  if (!known) return { ok: true, errors: [], warnings };

  for (const [id, settings] of Object.entries((result.data as Settings).journeys)) {
    const journey = known.get(id);
    if (!journey) {
      warnings.push({ path: at(['journeys', id]), message: `No journey has the id "${id}".` });
      continue;
    }
    const expose = settings.expose ?? journey.expose ?? [];
    const name = settings.tool?.name ?? journey.tool?.name;
    const description = settings.tool?.description ?? journey.tool?.description;
    if (expose.length > 0 && (name === undefined || description === undefined)) {
      warnings.push({
        path: at(['journeys', id]),
        message: `The journey "${id}" is exposed, but neither it nor settings give its tool a ${name === undefined ? 'name' : 'description'}, so it is not offered to agents.`,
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
  return { ok: true, errors: [], warnings };
}
