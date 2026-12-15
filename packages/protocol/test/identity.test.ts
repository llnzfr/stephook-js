import { describe, expect, it } from 'vitest';
import { defaultToolName, isJourneyId, toolId, toolNameOf } from '../src';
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

describe('toolName', () => {
  const check = (over: object) => validateJourney({ ...getQuote, ...over });

  it('is used as written, without a warning', () => {
    expect(toolNameOf({ id: 'get-quote', toolName: 'priceMyCar_2' })).toBe('priceMyCar_2');
    expect(check({ toolName: 'priceMyCar_2' })).toMatchObject({ ok: true, warnings: [] });
  });

  it('defaults from the id, never the title, with a warning', () => {
    const journey = { title: 'Price my car!' };
    expect(toolNameOf({ ...getQuote, ...journey })).toBe('get_quote');
    expect(check(journey)).toMatchObject({
      ok: true,
      warnings: [{ path: '$.toolName', message: expect.stringContaining('named "get_quote"') }],
    });
  });

  it('needs no warning when no driver offers the journey', () => {
    expect(check({ expose: [] })).toMatchObject({ ok: true, warnings: [] });
  });

  it.each(['get-quote', 'Get quote', '2quotes', '_quote', '', 'a.b', 'a'.repeat(65), 7])(
    'rejects %j',
    (toolName) => {
      expect(check({ toolName })).toEqual({
        ok: false,
        errors: [{ path: '$.toolName', message: expect.stringMatching(/letters, numbers and/) }],
      });
    },
  );

  it.each(['a', 'a'.repeat(64)])('accepts %s', (toolName) => {
    expect(check({ toolName }).ok).toBe(true);
  });
});
