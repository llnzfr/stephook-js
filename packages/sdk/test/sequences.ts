/** Event sequences for the demo journeys, as the observer would send them. */
import type { Adapter, RunGoal, RunPath, StepEvent } from '@stephook/protocol';
import buyPolicy from '../../protocol/test/fixtures/demo/buy-policy';
import chooseCover from '../../protocol/test/fixtures/demo/choose-cover';
import getQuote from '../../protocol/test/fixtures/demo/get-quote';

export { buyPolicy, chooseCover, getQuote };

const done = (step: string): StepEvent => ({ type: 'done', step });

/** The quote's steps up to the branch, every one done. */
export const quoteForm: StepEvent[] = [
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
].map(done);

/** The checkout's steps up to the confirmation, every one done. */
export const checkoutForm: StepEvent[] = [
  'checkout-first-name',
  'checkout-last-name',
  'checkout-email',
  'checkout-phone',
  'checkout-start-date',
  'checkout-plan',
].map(done);

/** The same events as the observer sends them when an adapter performed the actions. */
export const performedBy = (actor: Adapter, events: StepEvent[]): StepEvent[] =>
  events.map((event) =>
    event.type.startsWith('goal.') || event.type === 'abandon'
      ? event
      : ({ ...event, actor } as StepEvent),
  );

export interface Scenario {
  name: string;
  journey: typeof getQuote;
  events: StepEvent[];
  /** How the journey went: the state the run ends in. */
  value: RunPath;
  /** Whether its goal was met. */
  goal: RunGoal;
}

export const scenarios: Scenario[] = [
  {
    name: 'a quote',
    journey: getQuote,
    events: [
      ...quoteForm,
      { type: 'seen', step: 'branch-quote-total', markers: ['quote-total'] },
      { type: 'done', step: 'quote-total', value: ' $82.10 ' },
      { type: 'goal.met', report: { plan: 'standard' } },
    ],
    value: 'completed',
    goal: 'met',
  },
  {
    name: 'a quote that fails on the server, whose error the page shows',
    journey: getQuote,
    events: [
      ...quoteForm,
      { type: 'goal.failed' },
      { type: 'seen', step: 'branch-quote-total', markers: ['quote-error'] },
      { type: 'done', step: 'quote-error', value: 'We could not quote this car.' },
    ],
    value: 'completed',
    goal: 'not_met',
  },
  {
    name: 'a quote the site never answers',
    journey: getQuote,
    events: [
      ...quoteForm,
      { type: 'seen', step: 'branch-quote-total', markers: ['quote-error'] },
      { type: 'done', step: 'quote-error', value: 'We could not quote this car.' },
      { type: 'abandon' },
    ],
    value: 'completed',
    goal: 'unknown',
  },
  {
    name: 'a step that errors',
    journey: getQuote,
    events: [done('quote-zip'), { type: 'error', step: 'quote-start', kind: 'not_operable' }],
    value: 'failed',
    goal: 'unknown',
  },
  {
    name: 'a quote with a date of birth the site refuses once',
    journey: getQuote,
    events: [
      ...quoteForm.slice(0, 6),
      { type: 'error', step: 'driver-dob', kind: 'rejected', message: 'Enter a past date.' },
      ...quoteForm.slice(6),
      { type: 'goal.met' },
      { type: 'seen', step: 'branch-quote-total', markers: ['quote-total'] },
      { type: 'done', step: 'quote-total' },
    ],
    value: 'completed',
    goal: 'met',
  },
  {
    name: 'a purchase the user declines',
    journey: buyPolicy,
    events: [...checkoutForm, { type: 'decline', step: 'checkout-confirm-accurate' }],
    value: 'declined',
    goal: 'unknown',
  },
  {
    name: 'a purchase the user reads up on and pays for',
    journey: buyPolicy,
    events: [
      ...checkoutForm,
      { type: 'approve', step: 'checkout-confirm-accurate' },
      { type: 'approve', step: 'checkout-read-documents' },
      { type: 'approve', step: 'checkout-pay' },
      { type: 'goal.met' },
    ],
    value: 'completed',
    goal: 'met',
  },
  {
    name: 'a purchase the user leaves at the payment',
    journey: buyPolicy,
    events: [
      ...checkoutForm,
      { type: 'approve', step: 'checkout-confirm-accurate' },
      { type: 'approve', step: 'checkout-read-documents' },
      { type: 'abandon' },
    ],
    value: 'abandoned',
    goal: 'unknown',
  },
  {
    name: 'a visit that ends mid-journey',
    journey: chooseCover,
    events: [{ type: 'abandon' }],
    value: 'abandoned',
    goal: 'unknown',
  },
  {
    name: 'a visit that ends after the site refused the request',
    journey: getQuote,
    events: [...quoteForm, { type: 'goal.failed' }, { type: 'abandon' }],
    value: 'abandoned',
    goal: 'not_met',
  },
  {
    name: 'a purchase that went through, left before the last confirmation',
    journey: buyPolicy,
    events: [
      ...checkoutForm,
      { type: 'approve', step: 'checkout-confirm-accurate' },
      { type: 'goal.met' },
      { type: 'abandon' },
    ],
    value: 'abandoned',
    goal: 'met',
  },
  {
    name: 'a step that errors after the goal was met',
    journey: getQuote,
    events: [
      done('quote-zip'),
      { type: 'goal.met' },
      { type: 'error', step: 'quote-start', kind: 'not_operable' },
    ],
    value: 'failed',
    goal: 'met',
  },
  {
    name: 'a purchase the user declines after the site refused it once',
    journey: buyPolicy,
    events: [
      ...checkoutForm,
      { type: 'goal.failed' },
      { type: 'decline', step: 'checkout-confirm-accurate' },
    ],
    value: 'declined',
    goal: 'not_met',
  },
];
