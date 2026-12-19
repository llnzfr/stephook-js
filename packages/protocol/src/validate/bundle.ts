import { z } from 'zod';
import type { SiteBundle } from '../bundle';
import type { JourneyData } from '../journey';
import { linkShapes, type Settings } from '../settings';
import { stepId, walkSteps } from '../walk';
import type { ValidationError } from './rules';
import {
  journeySchema,
  KEY,
  NAME,
  registry,
  toolDescription,
  toolName,
  toPublished,
} from './schema';

export const BUNDLE_SCHEMA_ID = 'https://stephook.com/schemas/bundle/v0.json';

function described<T extends z.ZodType>(schema: T, description: string): T {
  registry.add(schema, { description });
  return schema;
}

const journeyId = journeySchema.shape.id;

/** The settings in a bundle. */
export const settingsSchema = z.strictObject({
  links: described(
    z.enum(linkShapes),
    'How links to journeys are written: fragment (the default) or hash-route, for a site that routes with #.',
  ).optional(),
  journeys: described(
    z.record(
      journeyId,
      z.strictObject({
        enabled: described(z.boolean(), 'false switches the journey off.').optional(),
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

const catalogSchema = z.strictObject({
  id: z.string().regex(NAME).max(63),
  url: described(
    z
      .string()
      .regex(/^\/[^#\s]*$/)
      .max(2048),
    'A path on the site. {name} stands for a value the reader supplies.',
  ),
  key: described(z.string().regex(KEY), 'The data-stephook-key of each row.'),
});

const briefSchema = z.strictObject({
  slug: z.string().regex(/^[a-z0-9-]{1,64}$/),
  title: z.string().min(1).max(80),
  summary: z.string().min(1).max(280),
  journeys: described(z.array(journeyId).min(1), 'Journey ids, in the order to consider them.'),
});

/** The schema of a site bundle. `bundle.v0.json` is generated from it. */
export const bundleSchema = z.strictObject({
  $schema: z.string().optional(),
  site: described(z.string().min(1), "The site's key."),
  environment: z.string().min(1),
  version: described(z.int().positive(), 'The number of the release. Only goes up.'),
  configHash: described(
    z.string().regex(/^[0-9a-f]{64}$/),
    'Names the content, whatever the release.',
  ),
  publishedAt: z.iso.datetime(),
  allowedHosts: described(z.array(z.string().min(1)), 'The hosts the site runs on.').optional(),
  ingest: described(z.url({ protocol: /^https$/ }), 'Where pages send their events.').optional(),
  journeys: z.array(journeySchema),
  catalogs: z.array(catalogSchema),
  briefs: z.array(briefSchema),
  settings: settingsSchema,
  killed: described(
    z.strictObject({
      site: described(z.boolean(), 'Stops every journey on the site.'),
      journeys: described(z.array(journeyId), 'The ids of the journeys that are stopped.'),
    }),
    'What is stopped at once, whatever the settings say.',
  ),
});

export function buildBundleJsonSchema(): Record<string, unknown> {
  return toPublished(bundleSchema, BUNDLE_SCHEMA_ID, 'StepHook site bundle');
}

export type BundleValidation =
  | {
      ok: true;
      bundle: SiteBundle;
      /** The bundle is valid, but these are worth fixing. */
      warnings: ValidationError[];
    }
  | { ok: false; errors: ValidationError[] };

const at = (path: readonly PropertyKey[]) =>
  path.reduce<string>((out, key) => {
    if (typeof key === 'number') return `${out}[${key}]`;
    const part = String(key);
    return out + (/^[A-Za-z_$][\w$-]*$/.test(part) ? `.${part}` : `[${JSON.stringify(part)}]`);
  }, '$');

/** What to use instead of a field that settings no longer have. */
const removedFields: Record<string, string> = {
  toolName: 'Settings have no `toolName`: use `tool.name`.',
  text: 'Settings change no text but `tool.name` and `tool.description`.',
};

function explain(issue: z.core.$ZodIssue): ValidationError {
  const path = at(issue.path);
  const [first, , , third, fourth] = issue.path;
  if (issue.code === 'unrecognized_keys') {
    const inJourneySettings = first === 'settings' && issue.path.length === 3;
    const known = inJourneySettings ? issue.keys.map((key) => removedFields[key]) : [];
    if (known.length > 0 && known.every((message) => message !== undefined)) {
      return { path, message: known.join(' ') };
    }
    if (first === 'settings' && issue.path.length === 1 && issue.keys.includes('paused')) {
      return { path, message: 'Settings have no `paused`: use `killed.site`.' };
    }
    return { path, message: `Unknown field: ${issue.keys.map((key) => `"${key}"`).join(', ')}.` };
  }
  if (issue.code === 'invalid_key') {
    return { path, message: 'Use lowercase letters, numbers and hyphens, starting with a letter.' };
  }
  if (first === 'settings' && third === 'tool' && fourth === 'name') {
    return {
      path,
      message: 'Use up to 64 letters, numbers and underscores, starting with a letter.',
    };
  }
  if (issue.path.at(-1) === 'version') return { path, message: 'Use a positive whole number.' };
  if (issue.path.at(-1) === 'configHash') {
    return { path, message: 'Use the 64 lowercase hexadecimal characters of a SHA-256 hash.' };
  }
  if (issue.code === 'too_big' && issue.origin === 'string') {
    return { path, message: `Use at most ${String(issue.maximum)} characters.` };
  }
  if (issue.code === 'too_small' && issue.origin === 'string') {
    return { path, message: 'Use a string of text.' };
  }
  return { path, message: `${issue.message}.` };
}

/** The first of each value that appears twice. */
function repeats<T>(items: readonly T[], key: (item: T) => string) {
  const seen = new Set<string>();
  const twice: { index: number; id: string }[] = [];
  items.forEach((item, index) => {
    const id = key(item);
    if (seen.has(id)) twice.push({ index, id });
    seen.add(id);
  });
  return twice;
}

function checkSettings(settings: Settings, journeys: ReadonlyMap<string, JourneyData>) {
  const warnings: ValidationError[] = [];
  for (const [id, set] of Object.entries(settings.journeys)) {
    const journey = journeys.get(id);
    if (!journey) {
      warnings.push({
        path: at(['settings', 'journeys', id]),
        message: `No journey has the id "${id}".`,
      });
      continue;
    }
    const expose = set.expose ?? journey.expose ?? [];
    const name = set.tool?.name ?? journey.tool?.name;
    const description = set.tool?.description ?? journey.tool?.description;
    if (expose.length > 0 && (name === undefined || description === undefined)) {
      warnings.push({
        path: at(['settings', 'journeys', id]),
        message: `The journey "${id}" is exposed, but neither it nor settings give its tool a ${name === undefined ? 'name' : 'description'}, so it is not offered to agents.`,
      });
    }
    const confirms = new Set(
      [...walkSteps(journey.steps)].filter((step) => step.confirm !== undefined).map(stepId),
    );
    for (const step of Object.keys(set.confirm ?? {})) {
      if (confirms.has(step)) continue;
      warnings.push({
        path: at(['settings', 'journeys', id, 'confirm', step]),
        message: `The journey "${id}" has no confirm step with the id "${step}".`,
      });
    }
  }
  return warnings;
}

/**
 * Checks a whole site bundle: its shape, each journey with `validateJourney`, and that what names a
 * journey names one the bundle has. For tools and tests: a page uses a smaller check.
 */
export function validateBundle(
  value: unknown,
  validateJourney: (journey: unknown) => {
    ok: boolean;
    errors?: ValidationError[];
    warnings?: ValidationError[];
  },
): BundleValidation {
  const errors: ValidationError[] = [];
  const warnings: ValidationError[] = [];
  const journeys = (value as { journeys?: unknown } | null)?.journeys;
  // Each journey is checked by the journey validator, whose messages say more than the schema's.
  const shape = bundleSchema.extend({ journeys: z.array(z.unknown()) }).safeParse(value);
  if (!shape.success) errors.push(...shape.error.issues.map(explain));
  if (Array.isArray(journeys)) {
    journeys.forEach((journey, index) => {
      const result = validateJourney(journey);
      const inBundle = ({ path, message }: ValidationError) => ({
        path: `$.journeys[${index}]${path.slice(1)}`,
        message,
      });
      errors.push(...(result.errors ?? []).map(inBundle));
      warnings.push(...(result.warnings ?? []).map(inBundle));
    });
  }
  if (errors.length > 0) return { ok: false, errors };

  const bundle = value as SiteBundle;
  const byId = new Map(bundle.journeys.map((journey) => [journey.id, journey]));
  for (const { index, id } of repeats(bundle.journeys, ({ id }) => id)) {
    errors.push({ path: `$.journeys[${index}].id`, message: `Two journeys have the id "${id}".` });
  }
  for (const { index, id } of repeats(bundle.catalogs, ({ id }) => id)) {
    errors.push({ path: `$.catalogs[${index}].id`, message: `Two catalogs have the id "${id}".` });
  }
  for (const { index, id } of repeats(bundle.briefs, ({ slug }) => slug)) {
    errors.push({ path: `$.briefs[${index}].slug`, message: `Two briefs have the slug "${id}".` });
  }
  bundle.briefs.forEach((brief, index) => {
    brief.journeys.forEach((id, each) => {
      if (byId.has(id)) return;
      errors.push({
        path: `$.briefs[${index}].journeys[${each}]`,
        message: `No journey has the id "${id}".`,
      });
    });
  });
  bundle.killed.journeys.forEach((id, index) => {
    if (byId.has(id)) return;
    warnings.push({
      path: `$.killed.journeys[${index}]`,
      message: `No journey has the id "${id}".`,
    });
  });
  warnings.push(...checkSettings(bundle.settings, byId));

  if (errors.length > 0) return { ok: false, errors };
  return { ok: true, bundle, warnings };
}
