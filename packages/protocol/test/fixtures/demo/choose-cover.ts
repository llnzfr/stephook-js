/** Pick cover on the price page and go to checkout. Buys nothing. */
import { defineJourney } from '../../../src';

export default defineJourney({
  id: 'choose-cover',
  intent: 'check.quote',
  tool: { name: 'choose_cover', description: 'Choose the cover for the quote on this page' },
  expose: ['webmcp'],
  goal: { start: { marker: 'cover-form' }, done: { marker: 'checkout-form' } },
  steps: [
    { choose: 'cover-level', schema: { type: 'string', enum: ['liability', 'standard', 'full'] } },
    { choose: 'cover-deductible', schema: { type: 'string', enum: ['250', '500', '1000'] } },
    { fill: 'cover-roadside', schema: { type: 'boolean' }, optional: true },
    { fill: 'cover-rental', schema: { type: 'boolean' }, optional: true },
    { click: 'cover-submit' },
  ],
});
