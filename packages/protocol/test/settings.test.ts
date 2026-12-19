import { readFileSync } from 'node:fs';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import type { JourneySettings, Settings } from '../src';
import { buildSettingsJsonSchema, SETTINGS_SCHEMA_ID, validateSettings } from '../src/validate';
import { buyPolicy, demos, omit } from './fixtures';

const settings = (journey: JourneySettings = {}, rest: object = {}): Settings => ({
  $schema: SETTINGS_SCHEMA_ID,
  site: 'sk_live_abc123',
  environment: 'production',
  version: 42,
  publishedAt: '2026-12-14T12:00:00Z',
  paused: false,
  journeys: { 'buy-policy': journey },
  ...rest,
});
const tool = (value: object) => settings({ tool: value } as JourneySettings);

const full = settings({
  enabled: true,
  expose: ['webmcp'],
  tool: { name: 'buy_policy', description: 'Buy this policy' },
  confirm: { 'checkout-confirm-accurate': { required: true } },
});

const schema = JSON.parse(
  readFileSync(new URL('../schema/settings.v0.json', import.meta.url), 'utf8'),
);
const matches = new Ajv2020({ strict: false, validateFormats: false }).compile(schema);

describe('validateSettings', () => {
  it('takes the shape of the links a site hands out', () => {
    for (const links of ['fragment', 'hash-route']) {
      expect(validateSettings({ ...settings(), links })).toMatchObject({ ok: true });
    }
    expect(validateSettings({ ...settings(), links: 'query' })).toMatchObject({
      ok: false,
      errors: [{ path: '$.links' }],
    });
  });

  it('accepts a full file, and one with nothing optional', () => {
    const least = settings();
    delete least.$schema;
    delete least.paused;
    for (const file of [full, least]) {
      expect(validateSettings(file, { journeys: demos })).toEqual({
        ok: true,
        errors: [],
        warnings: [],
      });
    }
  });

  it.each<[string, unknown, string]>([
    ['not an object', 'settings', '$'],
    ['a wrong type', settings({}, { paused: 'yes' }), '$.paused'],
    ['an unknown field', settings({}, { cohorts: [] }), '$'],
    ['version 0', settings({}, { version: 0 }), '$.version'],
    ['a negative version', settings({}, { version: -1 }), '$.version'],
    ['a fractional version', settings({}, { version: 1.5 }), '$.version'],
    ['a version in text', settings({}, { version: '42' }), '$.version'],
    ['a bad date', settings({}, { publishedAt: 'today' }), '$.publishedAt'],
    [
      'a bad journey id',
      settings({}, { journeys: { 'Not An Id': {} } }),
      '$.journeys["Not An Id"]',
    ],
    [
      'an object as text',
      tool({ description: { default: 'Buy', webmcp: 'Buy it' } }),
      '$.journeys.buy-policy.tool.description',
    ],
    ['empty text', tool({ description: '' }), '$.journeys.buy-policy.tool.description'],
    [
      'an unknown adapter',
      settings({ expose: ['markup'] } as unknown as JourneySettings),
      '$.journeys.buy-policy.expose[0]',
    ],
    [
      'a confirm flag of the wrong type',
      settings({ confirm: { pay: { required: 'no' } } } as unknown as JourneySettings),
      '$.journeys.buy-policy.confirm.pay.required',
    ],
  ])('rejects %s', (_, file, path) => {
    const result = validateSettings(file);
    expect(result.ok).toBe(false);
    expect(result.errors.map((error) => error.path)).toEqual([path]);
  });

  it('limits a tool description to 1024 characters', () => {
    expect(validateSettings(tool({ description: 'a'.repeat(1024) })).ok).toBe(true);
    expect(validateSettings(tool({ description: 'a'.repeat(1025) })).errors).toEqual([
      {
        path: '$.journeys.buy-policy.tool.description',
        message: 'Use at most 1024 characters.',
      },
    ]);
  });

  it.each<[string, object, RegExp]>([
    ['toolName', { toolName: 'buy_policy' }, /no `toolName`: use `tool.name`/],
    [
      'text',
      { text: { 'buy-policy.description': 'Buy' } },
      /no text but `tool.name` and `tool.description`/,
    ],
  ])('says what to use instead of %s', (_, journey, message) => {
    expect(validateSettings(settings(journey as JourneySettings)).errors).toEqual([
      { path: '$.journeys.buy-policy', message: expect.stringMatching(message) },
    ]);
  });

  it.each(['buy_policy', 'buyPolicy2', 'a'.repeat(64)])('takes %s as a tool name', (name) => {
    expect(validateSettings(tool({ name })).ok).toBe(true);
    expect(matches(tool({ name }))).toBe(true);
  });

  it.each(['', 'Buy the policy', 'buy-policy', 'buy.policy', '2buy', '_buy', 'a'.repeat(65)])(
    'refuses "%s" as a tool name',
    (name) => {
      expect(validateSettings(tool({ name })).errors).toEqual([
        {
          path: '$.journeys.buy-policy.tool.name',
          message: 'Use up to 64 letters, numbers and underscores, starting with a letter.',
        },
      ]);
      expect(matches(tool({ name }))).toBe(false);
    },
  );

  it('warns about what the given journeys lack, and only then', () => {
    const file = settings(
      {
        confirm: { 'checkout-email': { required: false } },
      },
      {},
    );
    file.journeys['not-deployed'] = { enabled: false };
    expect(validateSettings(file)).toEqual({ ok: true, errors: [], warnings: [] });
    const result = validateSettings(file, { journeys: [buyPolicy] });
    expect(result.ok).toBe(true);
    expect(result.warnings.map(({ path }) => path)).toEqual([
      '$.journeys.buy-policy.confirm.checkout-email',
      '$.journeys.not-deployed',
    ]);
  });

  it('warns when settings expose a journey whose tool has no name or description', () => {
    const observed = omit(buyPolicy, 'tool');
    const file = settings({ expose: ['webmcp'], tool: { name: 'buy_policy' } });
    expect(validateSettings(file, { journeys: [observed] }).warnings).toEqual([
      {
        path: '$.journeys.buy-policy',
        message: expect.stringMatching(/exposed, but .* a description, so it is not offered/),
      },
    ]);
    // The journey's own description fills the gap.
    expect(validateSettings(file, { journeys: [buyPolicy] }).warnings).toEqual([]);
  });
});

describe('settings.v0.json', () => {
  it('matches the source (run `pnpm --filter @stephook/protocol schema:build`)', () => {
    expect(schema).toEqual(buildSettingsJsonSchema());
    expect(schema.$id).toBe(SETTINGS_SCHEMA_ID);
  });

  it('accepts a full file and rejects an object as text', () => {
    expect(matches(full)).toBe(true);
    expect(matches(tool({ description: { default: 'Buy' } }))).toBe(false);
  });
});
