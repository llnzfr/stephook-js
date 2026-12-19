/** Events name the site's own journeys and steps once `JourneySteps` is augmented. */
import type { EventJourneyId, RunEndedEvent, TransitionEvent } from '@stephook/protocol';
import { expectTypeOf } from 'vitest';

declare module '@stephook/protocol' {
  interface JourneySteps {
    'get-quote': 'zip' | 'plan';
    'book-table': 'date';
  }
}

expectTypeOf<EventJourneyId>().toEqualTypeOf<'get-quote' | 'book-table'>();
expectTypeOf<TransitionEvent['journeyId']>().toEqualTypeOf<'get-quote' | 'book-table'>();
expectTypeOf<TransitionEvent['stepId']>().toEqualTypeOf<'zip' | 'plan' | 'date'>();

// A journey's id narrows the step to one of its own.
declare const moved: TransitionEvent;
if (moved.journeyId === 'book-table') expectTypeOf(moved.stepId).toEqualTypeOf<'date'>();

declare const ended: RunEndedEvent;
if (ended.journeyId === 'get-quote') {
  expectTypeOf(ended.stepId).toEqualTypeOf<'zip' | 'plan' | undefined>();
}
