import { defineJourney } from '@stephook/protocol';

export default defineJourney({
  id: 'get-quote',
  intent: 'check.quote',
  tool: { name: 'get_quote', description: 'Get a car insurance quote' },
  expose: ['webmcp'],
  goal: {
    start: { marker: 'quote-form' },
    done: { response: { url: '/api/quotes', method: 'POST', status: 201 } },
  },
  steps: [
    {
      fill: 'zip-code',
      schema: {
        type: 'string',
        pattern: '^\\d{5}$',
        description: 'ZIP code where the car is kept',
      },
    },
    { confirm: 'share-details' },
    { read: 'quote-total', schema: { type: 'string', description: 'The monthly price' } },
  ],
});
