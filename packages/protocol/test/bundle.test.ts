import { readFileSync } from 'node:fs';
import { build } from 'rolldown';
import { describe, expect, it } from 'vitest';

/** Every module `dist/<entry>` imports, following its own chunks. */
function imports(entry: string, seen = new Set<string>()): Set<string> {
  const source = readFileSync(new URL(`../dist/${entry}`, import.meta.url), 'utf8');
  for (const [, from] of source.matchAll(/^(?:import|export)\b[^;"']*?["']([^"']+)["'];/gm)) {
    if (seen.has(from!)) continue;
    seen.add(from!);
    if (from!.startsWith('./')) imports(from!.slice(2), seen);
  }
  return seen;
}

describe('the built package', () => {
  // The main entry ships to pages, the validator never does.
  it('keeps Zod and Ajv out of the main entry', () => {
    expect([...imports('index.js')].filter((from) => !from.startsWith('./'))).toEqual([]);
    expect([...imports('validate.js')]).toEqual(
      expect.arrayContaining(['zod', 'ajv/dist/2020.js']),
    );
  });

  // The SDK imports `defineJourney` and the types; the intent table must not come with them.
  it('lets a bundler drop the intent table', async () => {
    const entry = new URL('../dist/index.js', import.meta.url).pathname;
    const bundle = await build({
      input: 'page',
      plugins: [
        {
          name: 'page',
          resolveId: (id) => (id === 'page' ? id : null),
          load: (id) =>
            id === 'page'
              ? `import { defineJourney } from ${JSON.stringify(entry)}; console.log(defineJourney);`
              : null,
        },
      ],
      write: false,
      output: { format: 'esm' },
    });
    const code = bundle.output.map((chunk) => ('code' in chunk ? chunk.code : '')).join('');
    expect(code).toContain('defineJourney');
    expect(code).not.toContain('Something sold');
    expect(code).not.toContain('allIntents');
  });
});
