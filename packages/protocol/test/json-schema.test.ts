import { readFileSync } from 'node:fs';
import { Ajv2020 } from 'ajv/dist/2020.js';
import { describe, expect, it } from 'vitest';
import { toJourneyData } from '../src';
import { buildJsonSchema, SCHEMA_ID } from '../src/validate';
import { demos, invalid } from './fixtures';

const committed = JSON.parse(
  readFileSync(new URL('../schema/journey.v0.json', import.meta.url), 'utf8'),
);
const validate = new Ajv2020({ strict: false }).compile(committed);

describe('journey.v0.json', () => {
  it('matches the source (run `pnpm --filter @stephook/protocol schema:build`)', () => {
    expect(committed).toEqual(buildJsonSchema());
    expect(committed.$id).toBe(SCHEMA_ID);
  });

  it.each(demos)('accepts $id', (demo) => {
    validate(toJourneyData(demo));
    expect(validate.errors).toBeNull();
  });

  // Duplicate ids, "only confirm" and a step after takeOver are beyond JSON Schema.
  it.each([
    'unknown-kind',
    'mixed-kinds',
    'run-step',
    'bad-argument-schema',
    'bad-intent',
    'selector-marker',
  ])('rejects %s', (name) => {
    expect(validate(invalid(name))).toBe(false);
  });
});
