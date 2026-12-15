import { describe, expect, it } from 'vitest';
import { defaultToolName, isJourneyId, toolId } from '../src';
import { validateJourney } from '../src/validate';
import { getQuote } from './fixtures';

describe('isJourneyId', () => {
  const longest = `a${'b'.repeat(62)}`;

  it.each(['get-quote', 'a-b-c', 'a1', 'step-2-of-3', longest])('accepts %s', (id) => {
    expect(isJourneyId(id)).toBe(true);
    expect(validateJourney({ ...getQuote, id }).ok).toBe(true);
  });

  it.each([
    'Get-Quote',
    'get_quote',
    '2-quotes',
    '-quote',
    'a',
    '',
    'get quote',
    'get-quote\n',
    `${longest}b`,
  ])('rejects %j', (id) => {
    expect(isJourneyId(id)).toBe(false);
    expect(validateJourney({ ...getQuote, id }).ok).toBe(false);
  });
});

describe('toolId', () => {
  it('is the journey id', () => {
    expect(toolId('get-quote')).toBe('get-quote');
  });
});

describe('defaultToolName', () => {
  it.each([
    ['get-quote', 'get_quote'],
    ['a-b-c', 'a_b_c'],
    ['checkout', 'checkout'],
    ['step-2-of-3', 'step_2_of_3'],
    ['plan2go', 'plan2go'],
    // Different ids never share a name.
    ['a--b', 'a__b'],
  ])('turns %s into %s', (id, name) => {
    expect(defaultToolName(id)).toBe(name);
  });
});
