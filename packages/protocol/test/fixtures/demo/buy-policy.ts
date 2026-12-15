/**
 * Buy the policy. The person confirms on the site's own control, then pays: the card fields are
 * out of the agent's reach.
 */
import { defineJourney } from '../../../src';

export default defineJourney({
  id: 'buy-policy',
  intent: 'create.order',
  description: 'Buy the car insurance policy on this page',
  title: 'Buy the policy',
  goal: { start: { marker: 'checkout-form' }, done: { marker: 'policy-number' } },
  steps: [
    { fill: 'checkout-first-name', schema: { type: 'string', description: 'First name' } },
    { fill: 'checkout-last-name', schema: { type: 'string', description: 'Last name' } },
    { fill: 'checkout-email', schema: { type: 'string', format: 'email', description: 'Email' } },
    { fill: 'checkout-phone', schema: { type: 'string', description: 'Phone number' } },
    {
      fill: 'checkout-start-date',
      schema: { type: 'string', format: 'date', description: 'The day cover starts' },
    },
    { choose: 'checkout-plan', schema: { type: 'string', enum: ['monthly', 'annual'] } },
    {
      confirm: 'checkout-confirm-accurate',
      text: 'The person confirms that the details are accurate.',
      level: 'ask',
    },
    {
      takeOver: 'card-details',
      text: 'The person reads the documents, enters their card and pays.',
    },
  ],
});
