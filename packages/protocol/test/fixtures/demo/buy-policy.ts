/** Buy the policy. The person confirms, then pays: the card fields are out of the agent's reach. */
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
      confirm: 'buy-policy',
      text: {
        default: 'Buy this policy?',
        webmcp: 'Ask the person to approve buying this policy.',
      },
    },
    {
      takeOver: 'card-details',
      text: 'Enter your card, confirm the two statements and pay.',
    },
  ],
});
