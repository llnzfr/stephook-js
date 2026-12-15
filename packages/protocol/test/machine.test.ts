import { describe, expect, it } from 'vitest';
import {
  coerceRead,
  compileJourney,
  defaultTimeouts,
  defineJourney,
  hashJourney,
  listKeys,
  outcomes,
  stepErrorKinds,
  stepId,
  toJourneyData,
  walkSteps,
  type JsonSchema,
  type StepState,
} from '../src';
import { buyPolicy, demos, getQuote } from './fixtures';

describe('compileJourney', () => {
  it.each(demos)('compiles $id', async (demo) => {
    const machine = compileJourney(demo);
    await expect(`${JSON.stringify(machine, null, 2)}\n`).toMatchFileSnapshot(
      `./machines/${demo.id}.json`,
    );
  });

  it('keeps the step ids as state names, in document order, then the goal and outcomes', () => {
    expect(Object.keys(compileJourney(getQuote).states)).toEqual([
      'quote-zip',
      'quote-start',
      'vehicle-year',
      'vehicle-make',
      'vehicle-model',
      'vehicle-next',
      'driver-dob',
      'driver-license-years',
      'driver-next',
      'history-accidents',
      'history-violations',
      'history-next',
      'branch-quote-total',
      'quote-total',
      'quote-failed',
      'goal',
      'goal_after_handover',
      ...outcomes,
    ]);
  });

  it('gives a step its marker, keys, timeout and exits', () => {
    const { initial, states } = compileJourney(getQuote);
    expect(initial).toBe('quote-zip');
    expect(states['quote-zip']).toEqual({
      type: 'step',
      kind: 'fill',
      marker: 'quote-zip',
      keys: ['get-quote.quote-zip.title', 'get-quote.quote-zip.description'],
      on: { done: 'quote-start' },
      timeout: defaultTimeouts.step,
      errors: {
        not_found: 'failed',
        not_operable: 'failed',
        rejected: 'quote-zip',
        timeout: 'failed',
        unexpected: 'failed',
      },
    });
    // A step's own timeout replaces the default.
    expect(states['vehicle-model']).toMatchObject({ timeout: 5000 });
  });

  it.each(demos)(
    'gives every step of $id the same error exits, only rejected looping back',
    (demo) => {
      for (const step of walkSteps(toJourneyData(demo).steps)) {
        const state = compileJourney(demo).states[stepId(step)] as StepState;
        expect(Object.keys(state.errors)).toEqual([...stepErrorKinds]);
        for (const [kind, to] of Object.entries(state.errors)) {
          expect(to).toBe(kind === 'rejected' ? stepId(step) : 'failed');
        }
      }
    },
  );

  it('names the same keys as listKeys, but for the journey’s own', () => {
    const keys = Object.values(compileJourney(getQuote).states).flatMap((state) =>
      state.type === 'step' ? (state.keys ?? []) : [],
    );
    expect(keys).toEqual(
      listKeys(getQuote)
        .map(({ key }) => key)
        .slice(2),
    );
  });

  it('turns a branch into cases, in list order, each rejoining after', () => {
    const { states } = compileJourney(getQuote);
    expect(states['branch-quote-total']).toMatchObject({
      cases: [
        { marker: 'quote-total', to: 'quote-total' },
        { marker: 'quote-error', to: 'quote-failed' },
      ],
    });
    expect(states['branch-quote-total']).not.toHaveProperty('on');
    expect(states['quote-total']).toMatchObject({
      kind: 'read',
      schema: { type: 'string' },
      on: { done: 'goal' },
    });
  });

  it('leads an empty case straight to the step after the branch', () => {
    const { states } = compileJourney(
      defineJourney({
        ...getQuote,
        steps: [
          {
            branch: [
              { when: { marker: 'a' }, steps: [] },
              { when: { marker: 'b' }, steps: [] },
            ],
          },
          { click: 'next' },
        ],
      }),
    );
    expect(states['branch-a']).toMatchObject({ cases: [{ to: 'next' }, { to: 'next' }] });
  });

  it('sends a yes at a confirmation on, and a no to person_declined', () => {
    expect(compileJourney(buyPolicy).states['checkout-confirm-accurate']).toMatchObject({
      marker: 'checkout-confirm-accurate',
      level: 'ask',
      keys: ['buy-policy.checkout-confirm-accurate.text'],
      on: { approve: 'card-details', decline: 'person_declined' },
      timeout: defaultTimeouts.confirm,
    });
  });

  it('keeps a declared level, and that a confirmation or an argument may be skipped', () => {
    const { states } = compileJourney(
      defineJourney({
        ...getQuote,
        steps: [
          { fill: 'a', schema: { type: 'string' }, optional: true },
          { confirm: 'b', text: 'Approve.', level: 'passkey', required: false },
        ],
      }),
    );
    expect(states.a).toMatchObject({ optional: true });
    expect(states.b).toMatchObject({ level: 'passkey', required: false });
  });

  it('keeps waiting for the goal after a takeOver', () => {
    const { states } = compileJourney(buyPolicy);
    expect(states['card-details']).toMatchObject({ on: { done: 'goal_after_handover' } });
    expect(states.goal_after_handover).toEqual({
      type: 'wait',
      timeout: defaultTimeouts.handover,
      expired: 'handed_over',
      on: { abandon: 'handed_over' },
    });
  });

  it('waits for the goal after the last step, and lets the goal end the run at any step', () => {
    const machine = compileJourney(getQuote, { timeouts: { goal: 1000 } });
    expect(machine.states.goal).toEqual({ type: 'wait', timeout: 1000, expired: 'wrong_outcome' });
    expect(machine.on).toEqual({
      'goal.met': 'succeeded',
      'goal.failed': 'wrong_outcome',
      abandon: 'abandoned',
    });
    for (const outcome of outcomes) expect(machine.states[outcome]).toEqual({ type: 'final' });
  });

  it('records the format, the journey and its hash', () => {
    expect(compileJourney(getQuote)).toMatchObject({
      format: 'stephook.machine/v0',
      journey: 'get-quote',
      hash: hashJourney(toJourneyData(getQuote)),
    });
  });
});

describe('hashJourney', () => {
  const data = toJourneyData(getQuote);

  it('ignores key order and undefined fields', () => {
    const reordered = Object.fromEntries(Object.entries(data).reverse());
    expect(hashJourney({ ...reordered, title: undefined } as unknown as typeof data)).toBe(
      hashJourney(data),
    );
  });

  it('changes when the journey does', () => {
    expect(hashJourney({ ...data, description: 'Get a quote' })).not.toBe(hashJourney(data));
  });
});

describe('coerceRead', () => {
  it.each<[unknown, JsonSchema | undefined, unknown]>([
    ['  $82.10 ', undefined, '$82.10'],
    ['82.10', { type: 'number' }, 82.1],
    ['-3', { type: 'integer' }, -3],
    ['TRUE', { type: 'boolean' }, true],
    ['false', { type: 'boolean' }, false],
    ['AB-123', { type: 'string', pattern: '^[A-Z]{2}-\\d+$' }, 'AB-123'],
    ['gold', { type: 'string', enum: ['silver', 'gold'] }, 'gold'],
    ['2', { type: 'integer', enum: [1, 2] }, 2],
  ])('reads %j as %j', (raw, schema, value) => {
    expect(coerceRead(raw, schema)).toEqual({ ok: true, value });
  });

  it.each<[unknown, JsonSchema | undefined]>([
    ['$82.10', { type: 'number' }],
    ['', { type: 'number' }],
    ['1.5', { type: 'integer' }],
    ['yes', { type: 'boolean' }],
    ['ab-123', { type: 'string', pattern: '^[A-Z]{2}-\\d+$' }],
    ['bronze', { type: 'string', enum: ['silver', 'gold'] }],
    ['{}', { type: 'object' }],
    [42, undefined],
  ])('does not read %j as %j', (raw, schema) => {
    expect(coerceRead(raw, schema)).toEqual({ ok: false });
  });
});
