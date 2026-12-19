import { expect, test } from 'vitest';
// @ts-expect-error The script is plain JavaScript.
import { changelogPage } from '../scripts/changelog.mjs';

test('a changelog becomes a page without its own title', () => {
  const page = changelogPage(
    '@stephook/sdk',
    '# @stephook/sdk\n\n## 0.1.0\n\n### Minor Changes\n\n- abc123: First release.\n',
  );
  expect(page).toContain('title: "@stephook/sdk"');
  expect(page).toContain('## 0.1.0');
  expect(page).not.toContain('# @stephook/sdk\n');
});

test('a package with no changelog says nothing is released', () => {
  expect(changelogPage('@stephook/sdk', undefined)).toContain('Nothing is released yet.');
});
