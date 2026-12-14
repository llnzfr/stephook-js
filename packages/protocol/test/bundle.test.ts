import { readFileSync } from 'node:fs';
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
  it('keeps Zod out of the main entry', () => {
    expect([...imports('index.js')].filter((from) => !from.startsWith('./'))).toEqual([]);
    expect([...imports('validate.js')]).toContain('zod');
  });
});
