/** Its own project: an augmentation applies to the whole program. Reads the built types. */
import { defineJourney, type Marker } from '@stephook/protocol';
import { expectTypeOf } from 'vitest';

declare module '@stephook/protocol' {
  interface Markers {
    'quote-form': true;
    'zip-code': true;
  }
}

expectTypeOf<Marker>().toEqualTypeOf<'quote-form' | 'zip-code'>();

defineJourney({
  id: 'augmented',
  intent: 'check.quote',
  description: 'Augmented',
  goal: { start: { marker: 'quote-form' }, done: { marker: 'zip-code' } },
  // @ts-expect-error not a marker of this app
  steps: [{ click: 'nope' }],
});
