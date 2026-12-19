/**
 * The seam the observer and the adapters are built against. The observer is the only sender of
 * events. An adapter acts on the page and paces itself by the run's read-only view.
 */
import { compileJourney, type Adapter, type StepEvent, type StepState } from '@stephook/protocol';
import { describe, expect, it } from 'vitest';
import { createMachine, type RunView } from '../src/engine';
import { buyPolicy, getQuote, performedBy, scenarios } from './sequences';

const finish = (journey: typeof getQuote, events: StepEvent[]) => {
  const run = createMachine(compileJourney(journey));
  for (const event of events) run.send(event);
  return run.snapshot();
};

describe('whoever acts', () => {
  it.each(scenarios)('ends $name the same way', ({ journey, events, value }) => {
    const { context: person, ...untagged } = finish(journey, events);
    const { context: driven, ...tagged } = finish(journey, performedBy('webmcp', events));
    expect(untagged.value).toBe(value);
    expect(tagged.value).toBe(value);
    // Only who did each step differs.
    expect({ ...driven, actor: undefined, performed: undefined }).toEqual({
      ...person,
      actor: undefined,
      performed: undefined,
    });
  });

  it('records the actor of the latest step event, and none for an untagged one', () => {
    const run = createMachine(compileJourney(getQuote));
    run.send({ type: 'done', step: 'quote-zip', actor: 'webmcp' });
    expect(run.snapshot().context.actor).toBe('webmcp');
    run.send({ type: 'done', step: 'quote-start' });
    expect(run.snapshot().context).not.toHaveProperty('actor');
  });
});

describe("an adapter's view", () => {
  it('has no way to change the run', () => {
    const { view } = createMachine(compileJourney(getQuote));
    expect(Object.keys(view).sort()).toEqual(['snapshot', 'subscribe']);
    expect(Object.isFrozen(view)).toBe(true);
    const copy = view.snapshot();
    copy.value = 'completed';
    copy.context.results.forged = true;
    expect(view.snapshot()).toMatchObject({ value: 'quote-zip', context: { results: {} } });
  });

  it('is enough to pace a journey, correct a refused value and stop at the confirmation', () => {
    const machine = compileJourney(buyPolicy);
    const run = createMachine(machine);
    const performed: string[] = [];

    // The page, watched by the observer: it refuses the first email it is given.
    let emails = 0;
    const act = (step: string, actor: Adapter) => {
      performed.push(step);
      const refused = step === 'checkout-email' && emails++ === 0;
      run.send(
        refused
          ? { type: 'error', kind: 'rejected', step, actor, message: 'Enter a valid email.' }
          : { type: 'done', step, actor },
      );
    };

    // The adapter: it only has the view and the page.
    const messages: string[] = [];
    const drive = (view: RunView) => {
      const next = () => {
        const { value, context } = view.snapshot();
        const { kind } = machine.states[value] as StepState;
        if (context.rejected) messages.push(context.rejected.message);
        if (kind === 'fill' || kind === 'choose') act(value, 'webmcp');
      };
      view.subscribe(next);
      next();
    };
    drive(run.view);

    expect(performed).toEqual([
      'checkout-first-name',
      'checkout-last-name',
      'checkout-email',
      'checkout-email',
      'checkout-phone',
      'checkout-start-date',
      'checkout-plan',
    ]);
    expect(messages).toEqual(['Enter a valid email.']);
    expect(run.snapshot().value).toBe('checkout-confirm-accurate');
  });
});
