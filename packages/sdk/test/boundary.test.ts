import { fileURLToPath } from 'node:url';
import { build, type RolldownOutput } from 'rolldown';
import { describe, expect, it } from 'vitest';

/**
 * What a page must never download. The schema converter and the validator behind it (Zod and the
 * generated JSON Schemas) are for the CLI, the server and `debug`. `debug` loads them on demand,
 * so a chunk that only a dynamic import reaches is fine. Everything a page loads up front is not.
 */
const FORBIDDEN_MODULES = [
  { pattern: /node_modules\/zod\//, what: 'Zod' },
  { pattern: /node_modules\/ajv\//, what: 'Ajv' },
  { pattern: /protocol\/(src|dist)\/validate/, what: '@stephook/protocol/validate' },
];
const FORBIDDEN_CODE = [
  { text: 'toJSONSchema', what: "Zod's JSON Schema converter" },
  // `toJourneyData` turns a library schema into JSON Schema. Journeys reach a page as JSON Schema.
  { text: 'cannot be converted to JSON Schema', what: 'the Standard Schema converter' },
];

type Chunk = Extract<RolldownOutput['output'][number], { type: 'chunk' }>;

/** The chunks a page loads before it runs: the entry and everything it imports statically. */
function loadedUpFront(output: RolldownOutput['output']): Chunk[] {
  const chunks = new Map(
    output
      .filter((each): each is Chunk => each.type === 'chunk')
      .map((each) => [each.fileName, each]),
  );
  const seen = new Set<Chunk>();
  const visit = (chunk: Chunk | undefined) => {
    if (!chunk || seen.has(chunk)) return;
    seen.add(chunk);
    for (const name of chunk.imports) visit(chunks.get(name));
  };
  for (const chunk of chunks.values()) if (chunk.isEntry) visit(chunk);
  return [...seen];
}

/** What is in the files a page loads up front but must not be, each as a readable line. */
export function offenders(output: RolldownOutput['output']): string[] {
  const found: string[] = [];
  for (const chunk of loadedUpFront(output)) {
    for (const id of chunk.moduleIds) {
      for (const { pattern, what } of FORBIDDEN_MODULES) {
        if (pattern.test(id)) found.push(`${chunk.fileName} includes ${what} (${id})`);
      }
    }
    for (const { text, what } of FORBIDDEN_CODE) {
      if (chunk.code.includes(text)) found.push(`${chunk.fileName} includes ${what}`);
    }
  }
  return found;
}

const sdk = (path: string) => fileURLToPath(new URL(`../src/${path}`, import.meta.url));

describe('what a page loads up front', () => {
  for (const entry of ['index.ts', 'browser.ts']) {
    it(`leaves the converter and validator out of ${entry}`, async () => {
      const { output } = await build({
        input: sdk(entry),
        write: false,
        output: { format: 'esm' },
      });
      expect(offenders(output), 'Keep these out of the browser bundle').toEqual([]);
    });
  }

  it('keeps the validator in a chunk that only `debug` loads', async () => {
    const { output } = await build({
      input: sdk('browser.ts'),
      write: false,
      output: { format: 'esm' },
    });
    const all = output.filter((each): each is Chunk => each.type === 'chunk');
    expect(all.some((chunk) => chunk.moduleIds.some((id) => /node_modules\/zod\//.test(id)))).toBe(
      true,
    );
    expect(offenders(output)).toEqual([]);
  });

  it('fails when a page entry imports the validator', async () => {
    const { output } = await build({
      input: 'page',
      plugins: [
        {
          name: 'page',
          resolveId: (id) => (id === 'page' ? id : null),
          load: (id) =>
            id === 'page'
              ? `import { validateJourney } from '@stephook/protocol/validate'; console.log(validateJourney);`
              : null,
        },
      ],
      write: false,
      output: { format: 'esm' },
    });
    const found = offenders(output);
    expect(found.join('\n')).toMatch(/includes Zod/);
  });

  it('fails when a page entry imports the Standard Schema converter', async () => {
    const { output } = await build({
      input: 'page',
      plugins: [
        {
          name: 'page',
          resolveId: (id) => (id === 'page' ? id : null),
          load: (id) =>
            id === 'page'
              ? `import { toJourneyData } from '@stephook/protocol'; console.log(toJourneyData);`
              : null,
        },
      ],
      write: false,
      output: { format: 'esm' },
    });
    expect(offenders(output).join('\n')).toMatch(/includes the Standard Schema converter/);
  });
});
