// @vitest-environment jsdom
import { describe, expect, it } from 'vitest';
import { IN_PAGE_MESSAGE } from '../src/server/guard';

describe('the server entry in a page', () => {
  it('throws, naming the import to use', async () => {
    await expect(import('../src/server')).rejects.toThrow(IN_PAGE_MESSAGE);
    expect(IN_PAGE_MESSAGE).toContain('@stephook/sdk/browser');
  });
});
