/**
 * The JSON Schema 2020-12 meta-schema, in Zod. Only the keywords whose value has a fixed shape are
 * checked; any other keyword passes, as the specification has it. A JSON Schema validator would do
 * this too, but it is a dependency for every site, and most compile schemas to code, which a strict
 * Content Security Policy blocks.
 */
import { z } from 'zod';

const types = ['array', 'boolean', 'integer', 'null', 'number', 'object', 'string'] as const;

const count = z.number().refine((value) => Number.isInteger(value) && value >= 0, {
  error: 'must be a whole number, 0 or more',
});
const text = z.string({ error: 'must be string' });
const number = z.number({ error: 'must be number' });
const flag = z.boolean({ error: 'must be boolean' });
const list = z.array(z.unknown(), { error: 'must be array' });
const anchor = text.regex(/^[A-Za-z_][-A-Za-z0-9._]*$/, { error: 'must be a plain name' });
const isUnique = (items: readonly unknown[]) => new Set(items).size === items.length;
const names = z
  .array(text, { error: 'must be array' })
  .refine(isUnique, { error: 'must not have duplicate items' });
const type = z.enum(types, { error: `must be one of ${types.join(', ')}` });

/** A schema is an object of keywords, or `true` or `false`. */
const schema: z.ZodType = z.lazy(() =>
  z.unknown().superRefine((value, context) => {
    if (typeof value === 'boolean') return;
    const result = keywords.safeParse(value);
    for (const { path, message } of result.error?.issues ?? []) {
      context.addIssue({ code: 'custom', path, message });
    }
  }),
);
const schemas = z.record(z.string(), schema, { error: 'must be object' });
const schemaList = z.array(schema, { error: 'must be array' }).min(1, {
  error: 'must have at least one item',
});

const keywords = z
  .looseObject(
    {
      $id: text.regex(/^[^#]*#?$/, { error: 'must have no fragment' }),
      $schema: text,
      $ref: text,
      $anchor: anchor,
      $dynamicRef: text,
      $dynamicAnchor: anchor,
      $vocabulary: z.record(z.string(), flag, { error: 'must be object' }),
      $comment: text,
      $defs: schemas,

      prefixItems: schemaList,
      items: schema,
      contains: schema,
      additionalProperties: schema,
      properties: schemas,
      patternProperties: schemas,
      dependentSchemas: schemas,
      propertyNames: schema,
      if: schema,
      then: schema,
      else: schema,
      allOf: schemaList,
      anyOf: schemaList,
      oneOf: schemaList,
      not: schema,
      unevaluatedItems: schema,
      unevaluatedProperties: schema,

      type: z.unknown().superRefine((value, context) => {
        const one = Array.isArray(value)
          ? z.array(type).min(1, { error: 'must have at least one item' }).refine(isUnique, {
              error: 'must not have duplicate items',
            })
          : type;
        const issue = one.safeParse(value).error?.issues[0];
        if (issue) context.addIssue({ code: 'custom', path: issue.path, message: issue.message });
      }),
      enum: list,
      multipleOf: number.positive({ error: 'must be more than 0' }),
      maximum: number,
      exclusiveMaximum: number,
      minimum: number,
      exclusiveMinimum: number,
      maxLength: count,
      minLength: count,
      pattern: text,
      maxItems: count,
      minItems: count,
      uniqueItems: flag,
      maxContains: count,
      minContains: count,
      maxProperties: count,
      minProperties: count,
      required: names,
      dependentRequired: z.record(z.string(), names, { error: 'must be object' }),

      title: text,
      description: text,
      deprecated: flag,
      readOnly: flag,
      writeOnly: flag,
      examples: list,
      format: text,
      contentEncoding: text,
      contentMediaType: text,
      contentSchema: schema,
    },
    { error: 'must be an object, true or false' },
  )
  .partial();

/** A schema of JSON Schemas. Issues have a message that reads on from "Not valid JSON Schema:". */
export const metaSchema = schema;
