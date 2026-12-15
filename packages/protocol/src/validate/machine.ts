import { z } from 'zod';
import { confirmLevels, stepKinds, type StepKind } from '../journey';
import { MACHINE_FORMAT, outcomes, type StepErrorKind } from '../machine';
import { journeyIdPattern } from '../identity';
import { argument, NAME, registry, toPublished } from './schema';

export const MACHINE_SCHEMA_ID = 'https://stephook.com/schemas/machine/v0.json';

const marker = z.string().regex(NAME);
/** A state's name: a step id, a waiting state or an outcome. */
const target = z.string().regex(/^[a-z][a-z0-9_-]*$/);
registry.add(target, { id: 'stateName', description: 'The name of a state in `states`.' });

const milliseconds = z.int().positive();

const errors = z.strictObject({
  not_found: target,
  not_operable: target,
  rejected: target,
  timeout: target,
  unexpected: target,
} satisfies Record<StepErrorKind, z.ZodType>);
registry.add(errors, {
  id: 'errors',
  description: 'Where each kind of step error leads. `rejected` leads back to the same step.',
});

const base = {
  type: z.literal('step'),
  keys: z.array(z.string().min(1)).min(1).optional(),
  timeout: milliseconds,
  errors,
};
const optional = z.literal(true).optional();
const done = z.strictObject({ done: target });

/** One strict object per step kind, so a state has exactly its kind's fields. */
const stepStates = {
  fill: z.strictObject({ kind: z.literal('fill'), marker, optional, on: done, ...base }),
  choose: z.strictObject({ kind: z.literal('choose'), marker, optional, on: done, ...base }),
  click: z.strictObject({ kind: z.literal('click'), marker, on: done, ...base }),
  waitFor: z.strictObject({ kind: z.literal('waitFor'), marker, on: done, ...base }),
  confirm: z.strictObject({
    kind: z.literal('confirm'),
    marker,
    required: z.literal(false).optional(),
    level: z.enum(confirmLevels),
    on: z.strictObject({ approve: target, decline: target }),
    ...base,
  }),
  takeOver: z.strictObject({ kind: z.literal('takeOver'), on: done, ...base }),
  branch: z.strictObject({
    kind: z.literal('branch'),
    cases: z.array(z.strictObject({ marker, to: target })).min(1),
    ...base,
  }),
  read: z.strictObject({
    kind: z.literal('read'),
    marker,
    optional,
    schema: argument.optional(),
    on: done,
    ...base,
  }),
} satisfies Record<StepKind, z.ZodType>;

const runExits = {
  'goal.met': target,
  'goal.failed': target,
  abandon: target,
};

const final = z.strictObject({ type: z.literal('final') });

const state = z.union([
  ...stepKinds.map((kind) => stepStates[kind]),
  z.strictObject({
    type: z.literal('wait'),
    timeout: milliseconds,
    expired: target,
    on: z.strictObject(runExits).partial().optional(),
  }),
  final,
]);
registry.add(state, { id: 'state' });

/** The schema of a compiled machine. `machine.v0.json` is generated from it. */
export const machineSchema = z.strictObject({
  format: z.literal(MACHINE_FORMAT),
  journey: z.string().regex(journeyIdPattern),
  hash: z.string().min(1),
  initial: target,
  on: z.strictObject(runExits),
  states: z.object(Object.fromEntries(outcomes.map((outcome) => [outcome, final]))).catchall(state),
});

export function buildMachineJsonSchema(): Record<string, unknown> {
  return toPublished(machineSchema, MACHINE_SCHEMA_ID, 'StepHook machine');
}
