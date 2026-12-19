import { describe, expect, it } from 'vitest';
import { missingDocs, publicChanges } from './check-docs.mjs';

const TYPE = 'packages/protocol/src/journey.ts';
const SCHEMA = 'packages/protocol/schema/journey.v0.json';
const PAGE = 'apps/docs/src/content/docs/reference/journey-format.md';

describe('missingDocs', () => {
  it('fails a changed public type with no docs change', () => {
    expect(missingDocs([TYPE])).toEqual([TYPE]);
  });

  it('fails a changed schema with no docs change', () => {
    expect(missingDocs([SCHEMA, 'README.md'])).toEqual([SCHEMA]);
  });

  it('passes when a page changes in the same pull request', () => {
    expect(missingDocs([TYPE, PAGE])).toEqual([]);
  });

  it('passes when a sample changes in the same pull request', () => {
    expect(missingDocs([TYPE, 'apps/docs/src/samples/get-quote.ts'])).toEqual([]);
  });

  it('does not count a change to the docs site chrome', () => {
    expect(missingDocs([TYPE, 'apps/docs/src/styles/global.css'])).toEqual([TYPE]);
  });

  it('passes with the no-docs-needed label', () => {
    expect(missingDocs([TYPE], ['no-docs-needed'])).toEqual([]);
  });

  it('ignores tests and other files', () => {
    expect(publicChanges(['packages/sdk/test/a.test.ts', 'packages/sdk/src/a.test.ts'])).toEqual(
      [],
    );
    expect(missingDocs(['.github/workflows/ci.yml', 'packages/sdk/package.json'])).toEqual([]);
  });
});
