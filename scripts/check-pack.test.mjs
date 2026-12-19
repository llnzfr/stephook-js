import { describe, expect, it } from 'vitest';
import { missingFiles } from './check-pack.mjs';

describe('missingFiles', () => {
  it('passes when both files are packed', () => {
    expect(missingFiles(['LICENSE', 'NOTICE', 'dist/index.js'])).toEqual([]);
  });
  it('names each missing file', () => {
    expect(missingFiles(['LICENSE'])).toEqual(['NOTICE']);
    expect(missingFiles(['package.json'])).toEqual(['LICENSE', 'NOTICE']);
  });
});
