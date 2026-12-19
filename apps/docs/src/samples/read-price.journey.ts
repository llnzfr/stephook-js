import { defineJourney } from '@stephook/protocol';

// `read` returns what the page shows. The element must be visible, so a person sees the same value.
export default defineJourney({
  id: 'check-price',
  intent: 'check.quote',
  title: 'Check the monthly price',
  goal: {
    start: { marker: 'price-form' },
    done: { marker: 'price-total' },
  },
  steps: [
    { fill: 'zip-code', schema: { type: 'string', description: 'ZIP code where the car is kept' } },
    { click: 'show-price' },
    { read: 'price-total', schema: { type: 'string', description: 'The monthly price' } },
  ],
});
