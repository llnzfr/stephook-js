import { gzipSync } from 'node:zlib';
import { build } from 'rolldown';
import { describe, expect, it, vi } from 'vitest';
import { quote, settle } from './fakes';

/** The core ships on every page. Its whole budget is about 10 KB gzipped. */
const BUDGET = 10 * 1024;

describe('the built package', () => {
  it('keeps the driver, the validator and the signature check out of the core', async () => {
    const { output } = await build({
      input: new URL('../dist/index.js', import.meta.url).pathname,
      write: false,
      output: { format: 'esm', minify: true },
    });
    const chunks = output.filter((file) => file.type === 'chunk');
    const core = new Set<string>();
    const follow = (name: string) => {
      const chunk = chunks.find(({ fileName }) => fileName === name);
      if (!chunk || core.has(name)) return;
      core.add(name);
      chunk.imports.forEach(follow);
    };
    follow(chunks.find(({ isEntry }) => isEntry)!.fileName);

    const inCore = chunks.filter(({ fileName }) => core.has(fileName));
    const modules = inCore.flatMap(({ moduleIds }) => moduleIds).join('\n');
    const size = gzipSync(inCore.map(({ code }) => code).join('')).length;
    console.info(`SDK core: ${size} bytes gzipped`);
    expect(modules).not.toMatch(/webmcp|validate|verify|zod|ajv/);
    expect(chunks.some(({ moduleIds }) => moduleIds.some((id) => /webmcp/.test(id)))).toBe(true);
    expect(size).toBeLessThanOrEqual(BUDGET);
  });

  it('makes no network request without a site key or a settings URL', async () => {
    const fetch = vi.fn();
    vi.stubGlobal('fetch', fetch);
    vi.stubGlobal('document', {});
    const { stephook } = await import('../src/index');
    stephook.init({ journeys: [quote] });
    await settle();
    expect(fetch).not.toHaveBeenCalled();
    vi.unstubAllGlobals();
  });
});
