import { z } from 'zod';
import {
  BATCH_MAX_EVENTS,
  bindings,
  bundleRejections,
  bundleSources,
  callErrorKinds,
  callStatuses,
  confirmAnswers,
  connectionFailures,
  EVENT_SCHEMA_VERSION,
  installs,
  linkIgnoredReasons,
  markerProblems,
  runEndReasons,
  transitionCauses,
  type AnyEvent,
  type EventBatch,
} from '../event';
import { confirmLevels, stepKinds } from '../journey';
import { runChannels, runGoals, runPaths, stepErrorKinds } from '../machine';
import type { ValidationError } from './rules';
import { intentSchema, journeySchema, KEY, markerValue, NAME, registry, toolName } from './schema';

export const EVENT_SCHEMA_ID = `https://stephook.com/schemas/event/v${EVENT_SCHEMA_VERSION}.json`;

function described<T extends z.ZodType>(schema: T, description: string): T {
  registry.add(schema, { description });
  return schema;
}

const journeyId = journeySchema.shape.id;
/** A step id, a path, or the state after the last step. */
const state = z.string().regex(NAME);
const stepId = described(state, 'The id of the step.');
const stepKind = z.enum(stepKinds);
const marker = described(z.string().regex(KEY), 'The data-stephook-key the step looks for.');
const ms = described(z.int().nonnegative(), 'How long it took, in milliseconds.');
const isTrusted = described(
  z.boolean(),
  "Whether the browser says a person's own input did it. Absent where nothing was pressed.",
);
/** An id or a name that somebody else chose: bounded, and no more is known of it. */
const label = (max: number) => z.string().min(1).max(max);
const thrown = described(label(64), 'The name of what was thrown. Never its message.');
/** The names of arguments. Never their values. */
const names = z.array(z.string().regex(NAME).max(64)).max(64);

/** What every event carries. */
const envelope = {
  schemaVersion: described(
    z.literal(EVENT_SCHEMA_VERSION),
    "The version of this format. It goes up when a field's meaning changes or a field goes.",
  ),
  eventId: described(label(64), 'Random, one per event: an event received twice is counted once.'),
  at: described(
    z.int().nonnegative(),
    "When it happened by the page's clock, in milliseconds since 1970. For order within a run.",
  ),
  site: described(label(128), 'The site key.').optional(),
  configHash: described(
    z.string().regex(/^[0-9a-f]{64}$/),
    'Names the content of the bundle in use.',
  ).optional(),
  bundleVersion: described(z.int().positive(), 'The release of the bundle in use.').optional(),
  source: described(
    z.enum(bundleSources),
    'Where the bundle in use came from: StepHook on this page, the copy saved on an earlier page, a local file in development, or none.',
  ),
  sdkVersion: label(32),
  install: described(z.enum(installs), 'How the SDK got onto the page.'),
  sessionId: described(
    label(128),
    "The page's own analytics id for the visit, when its code gives one.",
  ).optional(),
  personId: described(
    label(128),
    "The page's own analytics id for the person, when its code gives one.",
  ).optional(),
  intent: intentSchema.optional(),
  variant: described(
    label(64),
    'The variant of an experiment the visit is in, when there is one.',
  ).optional(),
};

/** What an event of a run carries. */
const run = {
  journeyId,
  runId: described(label(64), 'The run. One for the whole journey, over every page it crosses.'),
  journeyVersion: described(label(128), 'Names the journey as it was when the run started.'),
  channel: described(
    z.enum(runChannels),
    "What drove the run: page (nobody performed it), webmcp (an agent called its tool), url (a link), bot (the site's own code) or test.",
  ),
};

const kind = <Type extends string, Shape extends z.ZodRawShape>(
  type: Type,
  description: string,
  shape: Shape,
) => described(z.strictObject({ type: z.literal(type), ...envelope, ...shape }), description);

const call = {
  journeyId,
  status: described(
    z.enum(callStatuses),
    'How the call ended: a path, rejected (the site refused a value), not_run, or waiting_for_person at a confirmation.',
  ),
  goal: z.enum(runGoals).optional(),
  ms,
  errorKind: z.enum(callErrorKinds).optional(),
  stepId: stepId.optional(),
};

const kinds = [
  kind('run_started', 'A run started.', run),
  kind('transition', 'A step was done, and the run moved from one state to another.', {
    ...run,
    stepId,
    stepKind: stepKind.optional(),
    from: described(state, 'The state the run was in: a step id.'),
    to: described(state, 'The state it is in now: a step id, goal, or the path it ended on.'),
    cause: described(z.enum(transitionCauses), 'Why the run moved.'),
    isTrusted: isTrusted.optional(),
    offPath: described(
      z.literal(true),
      'The run was not at this step, so nothing moved.',
    ).optional(),
  }),
  kind(
    'step_error',
    'A step went wrong. rejected is the site refusing an input: the run stays at the step. Any other kind ends the run.',
    {
      journeyId,
      runId: run.runId.optional(),
      journeyVersion: run.journeyVersion.optional(),
      channel: run.channel.optional(),
      stepId,
      stepKind: stepKind.optional(),
      errorKind: z.enum(stepErrorKinds),
      marker: marker.optional(),
      value: described(
        markerValue,
        'The data-stephook-value that narrows the marker: a public id.',
      ).optional(),
      problem: described(
        z.enum(markerProblems),
        'What is wrong with the marker on the page.',
      ).optional(),
      found: described(
        label(128),
        'What was there instead: the kind of element, or how many.',
      ).optional(),
      isTrusted: isTrusted.optional(),
    },
  ),
  kind('confirm', 'The user answered a confirmation, or left it until the run went stale.', {
    ...run,
    stepId,
    stepKind: stepKind.optional(),
    level: z.enum(confirmLevels),
    answer: z.enum(confirmAnswers),
    isTrusted: isTrusted.optional(),
  }),
  kind(
    'run_ended',
    'A run is over. Two facts: how the journey went (path), and whether its goal was met (goal).',
    {
      ...run,
      path: z.enum(runPaths),
      goal: z.enum(runGoals),
      stepId: described(state, 'The step the run ended at.').optional(),
      reason: described(z.enum(runEndReasons), 'Why an abandoned run ended.').optional(),
      errorKind: z.enum(stepErrorKinds).optional(),
      marker: marker.optional(),
      ms: described(
        z.int().nonnegative(),
        'How long the run took, over every page it crossed, in milliseconds.',
      ),
      report: described(
        z.record(z.string().max(128), z.unknown()),
        "The fields the journey's goal names, from the response that met it. Nothing else of the response.",
      ).optional(),
    },
  ),
  kind(
    'partial_fill',
    'A link was opened. The names of the arguments it left for the user. Never a value, never the link.',
    {
      journeyId,
      missing: names,
      invalid: names,
      ignored: described(names, 'Arguments no link may fill, such as a password.'),
      unknown: described(z.int().nonnegative(), 'How many names the journey does not have.'),
      via: described(label(64), 'What the link says sent it. Checked by nobody.').optional(),
    },
  ),
  kind('unknown_journey', 'A link named a journey the site does not have.', {
    name: described(
      z.union([journeyId, z.literal('invalid')]),
      "The id the link named if it could be a journey's, or invalid.",
    ),
  }),
  kind('link_ignored', 'A link was read and not acted on.', {
    journeyId: journeyId.optional(),
    reason: z.enum(linkIgnoredReasons),
  }),
  kind('link_performed', 'A link did what it could, up to the first confirmation.', call),
  kind('tool_call', "An agent called a journey's tool, and the call answered.", {
    ...call,
    toolName,
    channel: run.channel,
  }),
  kind('connection', "A journey's tool was offered through an agent interface, or could not be.", {
    journeyId,
    toolName,
    protocol: described(label(32), 'The interface, such as webmcp.'),
    protocolVersion: label(32).optional(),
    ok: z.boolean(),
    binding: described(
      z.enum(bindings),
      'What answers: the browser itself, a polyfill, or something else.',
    ).optional(),
    reason: described(z.enum(connectionFailures), 'Why the tool could not be offered.').optional(),
    thrown: thrown.optional(),
  }),
  kind('settings_rejected', 'A site bundle failed a check. The bundle in use stays.', {
    reason: z.enum(bundleRejections),
  }),
  kind('sdk_error', 'Something went wrong inside the SDK. The page carries on.', {
    journeyId: journeyId.optional(),
    during: described(label(64), 'What the SDK was doing, such as webmcp.attach.'),
    thrown,
  }),
] as const;

/** The schema of one event. `event.v1.json` is generated from it. */
export const eventSchema = z.discriminatedUnion('type', kinds);

/** The schema of what a page sends. */
export const eventBatchSchema = z.strictObject({
  events: z.array(eventSchema).min(1).max(BATCH_MAX_EVENTS),
});

export function buildEventJsonSchema(): Record<string, unknown> {
  const { $schema, ...schema } = z.toJSONSchema(eventSchema, {
    target: 'draft-2020-12',
    metadata: registry,
  });
  return { $schema, $id: EVENT_SCHEMA_ID, title: 'StepHook event', ...schema };
}

export type EventValidation =
  { ok: true; event: AnyEvent } | { ok: false; errors: ValidationError[] };

export type BatchValidation =
  { ok: true; batch: EventBatch } | { ok: false; errors: ValidationError[] };

const errorsOf = (error: z.ZodError, base: string): ValidationError[] =>
  error.issues.map((issue) => ({
    path: issue.path.reduce<string>(
      (out, key) => out + (typeof key === 'number' ? `[${key}]` : `.${String(key)}`),
      base,
    ),
    message:
      issue.code === 'unrecognized_keys'
        ? `Unknown field: ${issue.keys.map((key) => `"${key}"`).join(', ')}.`
        : `${issue.message}.`,
  }));

/** Checks one event as StepHook receives it. An unknown field is an error: nothing rides along. */
export function validateEvent(value: unknown): EventValidation {
  const parsed = eventSchema.safeParse(value);
  if (parsed.success) return { ok: true, event: parsed.data as unknown as AnyEvent };
  return { ok: false, errors: errorsOf(parsed.error, '$') };
}

/** Checks what a page sends: its events, and how many. Its size in bytes is for the receiver. */
export function validateEventBatch(value: unknown): BatchValidation {
  const parsed = eventBatchSchema.safeParse(value);
  if (parsed.success) return { ok: true, batch: parsed.data as unknown as EventBatch };
  return { ok: false, errors: errorsOf(parsed.error, '$') };
}
