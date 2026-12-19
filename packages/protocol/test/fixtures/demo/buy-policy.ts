/**
 * Buy the policy. The user confirms the details, then reads the documents and pays on the site's
 * own controls: the card fields are not steps of the journey.
 */
import { defineJourney } from '../../../src';

export default defineJourney({
  id: 'buy-policy',
  intent: 'create.order',
  title: 'Buy the policy',
  tool: { name: 'buy_policy', description: 'Buy the car insurance policy on this page' },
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
    { confirm: 'checkout-confirm-accurate', level: 'ask' },
    { confirm: 'checkout-read-documents', level: 'ask' },
    // The site's own Pay button, after the user has entered their card.
    { confirm: 'checkout-pay', level: 'ask' },
  ],
});
