import { describe, expect, it } from 'vitest';
import { listKeys } from '../src';
import { getQuote } from './fixtures';

describe('listKeys', () => {
  // Settings and results are keyed on these: a change here breaks stored data.
  it('pins the keys of the demo quote', () => {
    expect(listKeys(getQuote).map(({ key }) => key)).toMatchInlineSnapshot(`
      [
        "get-quote.description",
        "get-quote.title",
        "get-quote.quote-zip.title",
        "get-quote.quote-zip.description",
        "get-quote.vehicle-year.title",
        "get-quote.vehicle-year.description",
        "get-quote.vehicle-make.title",
        "get-quote.vehicle-make.description",
        "get-quote.vehicle-model.title",
        "get-quote.vehicle-model.description",
        "get-quote.driver-dob.title",
        "get-quote.driver-dob.description",
        "get-quote.driver-license-years.title",
        "get-quote.driver-license-years.description",
        "get-quote.history-accidents.title",
        "get-quote.history-accidents.description",
        "get-quote.history-violations.title",
        "get-quote.history-violations.description",
        "get-quote.quote-total.description",
        "get-quote.quote-failed.text",
      ]
    `);
  });

  it('gives each key its default', () => {
    const defaults = Object.fromEntries(listKeys(getQuote).map((k) => [k.key, k.default]));
    expect(defaults).toMatchObject({
      'get-quote.description': 'Get a car insurance quote',
      'get-quote.title': undefined,
      'get-quote.quote-zip.title': 'ZIP code',
      'get-quote.quote-zip.description': 'ZIP code where the car is kept',
      'get-quote.vehicle-year.title': undefined,
      'get-quote.quote-total.description': 'The monthly price, as the page shows it',
      'get-quote.quote-failed.text': 'No quote was returned. Hand back to the person.',
    });
  });
});
