import { existsSync, globSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';
import { sections } from '../src/sections.mjs';

const root = fileURLToPath(new URL('..', import.meta.url));
const built = (route: string) => existsSync(`${root}dist/${route}/index.html`);

// Reads the production build, which the test task runs first.
test.each(sections)('$label has a published page', ({ directory }) => {
  expect(built(directory)).toBe(true);
});

test('drafts are left out of the build', () => {
  const pages = globSync('**/*.{md,mdx}', { cwd: `${root}src/content/docs` });
  const drafts = pages.filter((page) =>
    /^draft: true$/m.test(readFileSync(`${root}src/content/docs/${page}`, 'utf8')),
  );
  expect(drafts.filter((page) => built(page.replace(/\.mdx?$/, '')))).toEqual([]);
});
