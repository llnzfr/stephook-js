import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const read = (path: string) => readFileSync(fileURLToPath(new URL(path, import.meta.url)), 'utf8');

// The guide shows the tested Next.js example without its test-only lines. Every line it shows must
// still be in the example, so the guide can't drift from code that CI runs.
test('the Next.js sample is the tested example, less its test lines', () => {
  const example = read('../../../examples/next/app/stephook.tsx').split('\n');
  const shown = read('../src/samples/next-start.tsx')
    .split('\n')
    .filter((line) => line.trim() !== '');
  for (const line of shown) expect(example).toContain(line);
});
