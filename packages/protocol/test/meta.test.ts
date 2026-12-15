import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { metaSchema } from '../src/validate/meta';

/** Values of every JSON type, with the edges that keywords care about. */
const values = [
  null,
  true,
  false,
  0,
  1,
  -1,
  1.5,
  2.0,
  '',
  'a',
  'string',
  'a b',
  '#x',
  'https://a.example/b',
  [],
  ['a'],
  ['a', 'a'],
  ['string', 'null'],
  ['string', 'string'],
  ['strin'],
  [1],
  [null],
  [{}],
  [true],
  [{ type: 'strin' }],
  {},
  { a: 1 },
  { a: 'x' },
  { a: {} },
  { a: true },
  { a: ['b'] },
  { a: ['b', 'b'] },
  { type: 'string' },
  { type: 'strin' },
  { a: { minLength: -1 } },
  { properties: { a: { enum: 'x' } } },
  { items: { anyOf: [] } },
];
const keywords = [
  '$id',
  '$schema',
  '$ref',
  '$anchor',
  '$dynamicRef',
  '$dynamicAnchor',
  '$vocabulary',
  '$comment',
  '$defs',
  'prefixItems',
  'items',
  'contains',
  'additionalProperties',
  'properties',
  'patternProperties',
  'dependentSchemas',
  'propertyNames',
  'if',
  'then',
  'else',
  'allOf',
  'anyOf',
  'oneOf',
  'not',
  'unevaluatedItems',
  'unevaluatedProperties',
  'type',
  'const',
  'enum',
  'multipleOf',
  'maximum',
  'exclusiveMaximum',
  'minimum',
  'exclusiveMinimum',
  'maxLength',
  'minLength',
  'pattern',
  'maxItems',
  'minItems',
  'uniqueItems',
  'maxContains',
  'minContains',
  'maxProperties',
  'minProperties',
  'required',
  'dependentRequired',
  'title',
  'description',
  'default',
  'deprecated',
  'readOnly',
  'writeOnly',
  'examples',
  'format',
  'contentEncoding',
  'contentMediaType',
  'contentSchema',
  'x-unknown',
];

describe('the meta-schema', () => {
  const ajv = new Ajv2020({ strict: false }).getSchema(
    'https://json-schema.org/draft/2020-12/schema',
  )!;

  it.each(keywords)('agrees with Ajv on every value of %s', (keyword) => {
    for (const value of values) {
      const schema = { [keyword]: value };
      expect([value, metaSchema.safeParse(schema).success]).toEqual([value, ajv(schema)]);
    }
  });

  it.each(values.map((value) => [JSON.stringify(value), value]))(
    'agrees with Ajv on %s as a schema',
    (_, value) => {
      expect(metaSchema.safeParse(value).success).toBe(ajv(value));
    },
  );

  it('says where in a nested schema it is wrong', () => {
    const schema = { properties: { a: { anyOf: [{ type: 'string' }, { type: 'strin' }] } } };
    expect(metaSchema.safeParse(schema).error!.issues).toMatchObject([
      {
        path: ['properties', 'a', 'anyOf', 1, 'type'],
        message: expect.stringContaining('must be one of'),
      },
    ]);
  });
});
