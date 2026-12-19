import { describe, expect, it } from 'vitest';
import { z } from 'zod';
import { defineJourney } from '../src';
import { validateJourney } from '../src/validate';
import { demos, getQuote, invalid } from './fixtures';

const errorsOf = (value: unknown) => {
  const result = validateJourney(value);
  return result.ok ? [] : result.errors;
};

const journey = (over: object) => ({ ...getQuote, ...over });

describe('validateJourney', () => {
  it.each(demos)('accepts $id', (demo) => {
    expect(errorsOf(demo)).toEqual([]);
  });

  it.each([
    ['unknown-kind', '$.steps[1]', /Unknown step kind: use one of fill, choose/],
    ['mixed-kinds', '$.steps[0]', /one kind, not click and waitFor/],
    ['duplicate-id', '$.steps[1]', /Two steps have the id "next"/],
    ['only-confirm', '$.steps', /at least one step that acts on the page/],
    ['take-over-step', '$.steps[1]', /no `takeOver` step.*a `confirm`.*with a `level`/],
    // There is no code step: a tool can do only what the page does.
    [
      'run-step',
      '$.steps[0]',
      /Unknown step kind: use one of fill, choose, click, waitFor, confirm, branch, read\./,
    ],
    ['bad-argument-schema', '$.steps[0].schema.type', /Not valid JSON Schema/],
    ['bad-intent', '$.intent', /"get.quote" is not an intent/],
    ['selector-marker', '$.steps[0].branch[0].steps[0].click', /lowercase letters/],
  ])('rejects %s', (name, path, message) => {
    expect(errorsOf(invalid(name))).toEqual([{ path, message: expect.stringMatching(message) }]);
  });

  it.each<[string, object, string, RegExp]>([
    ['a missing field', { intent: undefined }, '$.intent', /Missing "intent"/],
    ['an unknown field', { extra: 1 }, '$', /Unknown field: "extra"/],
    ['a bad journey id', { id: 'Get_Quote' }, '$.id', /2 to 63/],
    ['no steps', { steps: [] }, '$.steps', /at least one item/],
    ['an adapter listed twice', { expose: ['webmcp', 'webmcp'] }, '$.expose', /once/],
    ['an unknown adapter', { expose: ['markup'] }, '$.expose[0]', /webmcp/],
    // There are no targets any more: the observer always runs.
    ['targets', { targets: ['webmcp'] }, '$', /Unknown field: "targets"/],
    // Tool text is a plain string, written once: there is no per-target wording.
    [
      'per-target text',
      { tool: { name: 'get_quote', description: { default: 'x', webmcp: 'y' } } },
      '$.tool.description',
      /a string of text/,
    ],
    [
      'empty text',
      { tool: { name: 'get_quote', description: '' } },
      '$.tool.description',
      /a string of text/,
    ],
    ['an empty title', { title: '' }, '$.title', /a string of text/],
    [
      'a tool without a description',
      { tool: { name: 'get_quote' } },
      '$.tool.description',
      /Missing "description"/,
    ],
    [
      'a tool without a name',
      { tool: { description: 'Get a quote' } },
      '$.tool.name',
      /Missing "name"/,
    ],
    [
      'a done condition that is neither',
      { goal: { start: { marker: 'a' }, done: {} } },
      '$.goal.done',
      /\{ marker \} or \{ response \}/,
    ],
    [
      'a match with both tests',
      {
        goal: {
          start: { marker: 'a' },
          done: { response: { url: '/a', match: { path: 'b', exists: true, equals: 1 } } },
        },
      },
      '$.goal.done.response.match',
      /exists\? \} or/,
    ],
    ['a fill without a schema', { steps: [{ fill: 'a' }] }, '$.steps[0].schema', /Missing/],
  ])('rejects %s', (_, over, path, message) => {
    expect(errorsOf(journey(over))).toContainEqual({
      path,
      message: expect.stringMatching(message),
    });
  });

  it.each<[string, object, string, RegExp]>([
    [
      'an argument schema with a bad type',
      { steps: [{ fill: 'a', schema: { type: 'strin' } }] },
      '$.steps[0].schema.type',
      /Not valid JSON Schema/,
    ],
    [
      'an argument schema with a bad keyword value',
      { steps: [{ choose: 'a', schema: { type: 'string', enum: 'x' } }] },
      '$.steps[0].schema.enum',
      /Not valid JSON Schema: must be array/,
    ],
    [
      'a read schema with a bad type',
      { steps: [{ click: 'a' }, { read: 'b', schema: { type: 'strin' } }] },
      '$.steps[1].schema.type',
      /Not valid JSON Schema/,
    ],
    [
      'a read with text',
      { steps: [{ click: 'a' }, { read: 'b', text: 'x' }] },
      '$.steps[1]',
      /Unknown field: "text"/,
    ],
    [
      'a confirm with text',
      { steps: [{ click: 'a' }, { confirm: 'b', text: 'x' }] },
      '$.steps[1]',
      /A `confirm` has no `text`/,
    ],
    [
      'a confirm with text inside a branch',
      {
        steps: [
          { click: 'a' },
          { branch: [{ when: { marker: 'b' }, steps: [{ confirm: 'c', text: 'x' }] }] },
        ],
      },
      '$.steps[1].branch[0].steps[0]',
      /A `confirm` has no `text`/,
    ],
    [
      'a takeOver inside a branch',
      {
        steps: [
          { click: 'a' },
          { branch: [{ when: { marker: 'b' }, steps: [{ takeOver: 'c', text: 'x' }] }] },
        ],
      },
      '$.steps[1].branch[0].steps[0]',
      /no `takeOver` step/,
    ],
    [
      'a top-level description',
      { description: 'Get a quote' },
      '$',
      /no top-level `description`.*`tool.description`/,
    ],
    ['a toolName', { toolName: 'get_quote' }, '$', /no `toolName`: use `tool.name`/],
    [
      'expose: webmcp without a tool',
      { tool: undefined, expose: ['webmcp'] },
      '$.tool',
      /exposed to webmcp, so it needs `tool: \{ name, description \}`/,
    ],
    [
      'a confirm level that is not one of ask, passkey or out-of-band',
      { steps: [{ click: 'a' }, { confirm: 'b', level: 'sms' }] },
      '$.steps[1].level',
      /ask.*passkey.*out-of-band/,
    ],
    [
      'a confirm that names a selector, not the marker of the site control',
      { steps: [{ click: 'a' }, { confirm: '#approve' }] },
      '$.steps[1].confirm',
      /lowercase letters/,
    ],
    [
      'reads alone, which change nothing on the page',
      { steps: [{ read: 'a' }, { read: 'b' }] },
      '$.steps',
      /at least one step that acts on the page/,
    ],
    [
      'a step id that names an outcome',
      { steps: [{ click: 'a', id: 'failed' }] },
      '$.steps[0]',
      /"failed" names a state of every run/,
    ],
    [
      'a read that cannot come from text',
      { steps: [{ click: 'a' }, { read: 'b', schema: { type: 'object' } }] },
      '$.steps[1].schema.type',
      /one of string, number, integer, boolean, not object/,
    ],
    [
      'an argument description that is not text',
      { steps: [{ fill: 'a', schema: { description: 5 } }] },
      '$.steps[0].schema.description',
      /expected string/,
    ],
  ])('rejects %s', (_, over, path, message) => {
    expect(errorsOf(journey(over))).toEqual([{ path, message: expect.stringMatching(message) }]);
  });

  it.each([[[]], [['webmcp']]])('accepts expose: %j', (expose) => {
    expect(errorsOf(journey({ expose }))).toEqual([]);
  });

  it('accepts a journey with neither expose nor tool: it is observed only', () => {
    expect(validateJourney(journey({ tool: undefined, expose: undefined }))).toMatchObject({
      ok: true,
      warnings: [],
    });
  });

  it('accepts a tool on a journey that is not exposed, for settings to expose later', () => {
    expect(errorsOf(journey({ expose: undefined }))).toEqual([]);
  });

  it.each(['ask', 'passkey', 'out-of-band'])('accepts a confirm at level %s', (level) => {
    expect(errorsOf(journey({ steps: [{ click: 'a' }, { confirm: 'approve', level }] }))).toEqual(
      [],
    );
  });

  it('rejects something that is not an object', () => {
    expect(validateJourney(null).ok).toBe(false);
  });

  it('returns the stored form of a journey written with a library schema', () => {
    const result = validateJourney(
      defineJourney({
        ...getQuote,
        steps: [
          { fill: 'quote-zip', schema: z.string().describe('ZIP code') },
          { click: 'quote-start' },
        ],
      }),
    );
    expect(result).toMatchObject({
      ok: true,
      journey: {
        steps: [
          { fill: 'quote-zip', schema: { type: 'string', description: 'ZIP code' } },
          { click: 'quote-start' },
        ],
      },
    });
  });
});
