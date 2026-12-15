import { validateJourney } from '@stephook/protocol/validate';
import { expect, test } from 'vitest';

// Every journey shown in the docs is a file in src/samples, so a broken one fails here.
const samples = import.meta.glob<unknown>('../src/samples/*.ts', {
  eager: true,
  import: 'default',
});

test('there are samples to check', () => {
  expect(Object.keys(samples)).not.toHaveLength(0);
});

test.each(Object.entries(samples))('%s is a valid journey', (_file, journey) => {
  expect(validateJourney(journey)).toMatchObject({ ok: true });
});
