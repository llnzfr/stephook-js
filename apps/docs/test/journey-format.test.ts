import { readFileSync } from 'node:fs';
import { stepKinds } from '@stephook/protocol';
import { expect, test } from 'vitest';
import { JOURNEY_FORMAT, JOURNEY_FORMAT_PAGE } from '../scripts/events-paths.mjs';
import { journeyFormatPage } from '../scripts/journey-format.mjs';

const format = JSON.parse(readFileSync(JOURNEY_FORMAT, 'utf8')) as {
  properties: Record<string, { description?: string }>;
};
const page = readFileSync(JOURNEY_FORMAT_PAGE, 'utf8');

test('the journey format page is the one generated from the format (run `pnpm --filter @stephook/docs journey-format`)', async () => {
  expect(page).toBe(await journeyFormatPage(format, JOURNEY_FORMAT_PAGE));
});

test('the journey format page has a section for every kind of step', () => {
  for (const kind of stepKinds) expect(page).toContain(`### \`${kind}\`\n`);
});

test('the journey format page names every field of a journey, with what it says', () => {
  for (const [name, field] of Object.entries(format.properties)) {
    if (name === '$schema') continue;
    expect(page).toMatch(new RegExp(`\\| \`${name}\` +\\|`));
    if (field.description) expect(page).toContain(field.description);
  }
});
