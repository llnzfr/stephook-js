import { describe, expect, it } from 'vitest';
import { parseChangeset, problems, removedApi, requiredBump } from './check-api-bump.mjs';

const before = ['export function a(): void;', 'export function b(x: string): void;', ''].join('\n');

describe('removedApi', () => {
  it('ignores additions', () => {
    expect(removedApi(before, `${before}export function c(): void;\n`)).toEqual([]);
  });
  it('reports a removed export', () => {
    expect(removedApi(before, 'export function a(): void;\n')).toEqual([
      'export function b(x: string): void;',
    ]);
  });
  it('reports the old line of a changed signature', () => {
    const after = before.replace('b(x: string)', 'b(x: number)');
    expect(removedApi(before, after)).toEqual(['export function b(x: string): void;']);
  });
  it('ignores blank lines, warnings and line endings', () => {
    expect(
      removedApi('// Warning: x\n\r\nexport const a = 1;\r\n', 'export const a = 1;\n'),
    ).toEqual([]);
  });
  it('counts repeated lines', () => {
    expect(removedApi('}\n}\n', '}\n')).toEqual(['}']);
  });
});

describe('requiredBump', () => {
  it('is minor while the package is 0.x and major after', () => {
    expect(requiredBump('0.3.1')).toBe('minor');
    expect(requiredBump('1.0.0')).toBe('major');
  });
});

describe('parseChangeset', () => {
  it('reads each package and bump', () => {
    const text = '---\n\'@stephook/sdk\': minor\n"@stephook/protocol": patch\n---\n\nText.\n';
    expect(parseChangeset(text)).toEqual({
      '@stephook/sdk': 'minor',
      '@stephook/protocol': 'patch',
    });
  });
  it('reads an empty changeset', () => {
    expect(parseChangeset('---\n---\n')).toEqual({});
  });
});

describe('problems', () => {
  const pkg = { name: '@stephook/sdk', version: '0.2.0', removed: ['export function b(): void;'] };
  it('passes when nothing was removed', () => {
    expect(problems([{ ...pkg, removed: [] }], [])).toEqual([]);
  });
  it('fails without a changeset', () => {
    expect(problems([pkg], [])[0]).toMatch(/has no changeset.*needs a minor bump/s);
  });
  it('fails on a patch bump while 0.x', () => {
    expect(problems([pkg], ["---\n'@stephook/sdk': patch\n---\n"])[0]).toMatch(
      /has a patch changeset/,
    );
  });
  it('passes on a minor bump while 0.x', () => {
    expect(problems([pkg], ["---\n'@stephook/sdk': minor\n---\n"])).toEqual([]);
  });
  it('wants a major bump after 1.0', () => {
    const stable = { ...pkg, version: '1.2.0' };
    expect(problems([stable], ["---\n'@stephook/sdk': minor\n---\n"])).toHaveLength(1);
    expect(problems([stable], ["---\n'@stephook/sdk': major\n---\n"])).toEqual([]);
  });
  it('refuses a major bump while 0.x, even with nothing removed', () => {
    const quiet = { ...pkg, removed: [] };
    expect(problems([quiet], ["---\n'@stephook/sdk': major\n---\n"])[0]).toMatch(
      /still a prerelease/,
    );
    expect(problems([pkg], ["---\n'@stephook/sdk': major\n---\n"])).toHaveLength(1);
  });
  it('uses the highest bump across changesets', () => {
    const texts = ["---\n'@stephook/sdk': patch\n---\n", "---\n'@stephook/sdk': minor\n---\n"];
    expect(problems([pkg], texts)).toEqual([]);
  });
});
