/** Checked by `tsc` (`pnpm typecheck`); nothing here runs. */
import { expectTypeOf } from 'vitest';
import { z } from 'zod';
import { defineJourney, type Journey, type JourneyData, type Locator, type Step } from '../src';
import type { journeySchema } from '../src/validate';

const base = {
  id: 'typed',
  intent: 'check.quote',
  tool: { name: 'typed', description: 'Typed' },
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
  steps: [{ click: 'a' }, { confirm: 'approve', level: 'passkey', required: false }],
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
// @ts-expect-error there is no takeOver step
defineJourney({ ...base, steps: [{ click: 'a' }, { takeOver: 'pay' }] });
// @ts-expect-error a confirm has no text
defineJourney({ ...base, steps: [{ click: 'a' }, { confirm: 'b', text: 'x' }] });
// @ts-expect-error there is no toolName
defineJourney({ ...base, toolName: 'typed', steps: [{ click: 'a' }] });
// @ts-expect-error what agents read goes in tool.description
defineJourney({ ...base, description: 'Typed', steps: [{ click: 'a' }] });
// @ts-expect-error a tool needs both a name and a description
defineJourney({ ...base, tool: { name: 'typed' }, steps: [{ click: 'a' }] });
const perTarget = { name: 'a', description: { default: 'x' } };
// @ts-expect-error tool text is a plain string, with no per-target wording
defineJourney({ ...base, tool: perTarget, steps: [{ click: 'a' }] });
// @ts-expect-error there are no targets
defineJourney({ ...base, targets: ['webmcp'], steps: [{ click: 'a' }] });
// @ts-expect-error `markup` is not an adapter
defineJourney({ ...base, expose: ['markup'], steps: [{ click: 'a' }] });
// @ts-expect-error not a confirm level
defineJourney({ ...base, steps: [{ click: 'a' }, { confirm: 'b', level: 'sms' }] });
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
expectTypeOf<Extract<Step, { click: Locator }>['click']>().toEqualTypeOf<Locator>();
// A key that repeats is narrowed by its element's public value.
defineJourney({ ...base, steps: [{ click: { key: 'row', value: 'haircut' } }] });
// @ts-expect-error elements are found by marker, never by role and name
defineJourney({ ...base, steps: [{ click: { role: 'button', name: 'Send' } }] });
