/** Checked by `tsc` (`pnpm typecheck`); nothing here runs. */
import { expectTypeOf } from 'vitest';
import { z } from 'zod';
import { defineJourney, type Journey, type JourneyData, type Step } from '../src';
import type { journeySchema } from '../src/validate';

const base = {
  id: 'typed',
  intent: 'check.quote',
  description: 'Typed',
  goal: { start: { marker: 'a' }, done: { marker: 'b' } },
} as const;

defineJourney({
  ...base,
  steps: [
    { fill: 'a', schema: z.string() },
    { fill: 'b', schema: { type: 'integer', minimum: 1 }, optional: true },
  ],
});

defineJourney({
  ...base,
  expose: [],
  steps: [
    { click: 'a' },
    { confirm: 'approve', text: 'The person approves.', level: 'passkey', required: false },
  ],
});

defineJourney({
  ...base,
  steps: [
    { click: 'a' },
    { read: 'total' },
    { read: 'count', schema: z.number(), optional: true, id: 'items' },
  ],
});

// @ts-expect-error `read` takes no text
defineJourney({ ...base, steps: [{ read: 'a', text: 'x' }] });
// @ts-expect-error an unknown step kind
defineJourney({ ...base, steps: [{ hover: 'menu' }] });
// @ts-expect-error two kinds in one step
defineJourney({ ...base, steps: [{ click: 'a', waitFor: 'b' }] });
// @ts-expect-error a field of another kind
defineJourney({ ...base, steps: [{ click: 'a', schema: {} }] });
// @ts-expect-error `fill` needs a schema
defineJourney({ ...base, steps: [{ fill: 'a' }] });
// @ts-expect-error keyed text is a plain string, with no per-target wording
defineJourney({ ...base, steps: [{ takeOver: 'a', text: { default: 'x', webmcp: 'y' } }] });
// @ts-expect-error there are no targets
defineJourney({ ...base, targets: ['webmcp'], steps: [{ click: 'a' }] });
// @ts-expect-error `markup` is not a driver
defineJourney({ ...base, expose: ['markup'], steps: [{ click: 'a' }] });
// @ts-expect-error not a confirm level
defineJourney({ ...base, steps: [{ click: 'a' }, { confirm: 'b', text: 'x', level: 'sms' }] });
// @ts-expect-error `level` belongs to `confirm`
defineJourney({ ...base, steps: [{ click: 'a', level: 'ask' }] });
// @ts-expect-error there is no code step
defineJourney({ ...base, steps: [{ run: 'loadQuote' }] });
// @ts-expect-error nor a function anywhere in a step
defineJourney({ ...base, steps: [{ click: 'a', run: () => 1 }] });
// @ts-expect-error not an intent
defineJourney({ ...base, intent: 'get.quote', steps: [{ click: 'a' }] });
// @ts-expect-error not a field of a journey
defineJourney({ ...base, extra: true, steps: [{ click: 'a' }] });

// The hand-written types and the Zod schema describe the same journey.
type Parsed = import('zod').infer<typeof journeySchema>;
expectTypeOf<JourneyData['id']>().toEqualTypeOf<Parsed['id']>();
expectTypeOf<keyof JourneyData>().toEqualTypeOf<keyof Parsed>();
expectTypeOf<JourneyData>().toExtend<Journey>();
expectTypeOf<Extract<Step, { click: string }>['click']>().toEqualTypeOf<string>();
