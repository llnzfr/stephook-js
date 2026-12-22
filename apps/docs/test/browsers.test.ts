import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import { expect, test } from 'vitest';

const page = readFileSync(
  fileURLToPath(new URL('../src/content/docs/reference/browsers-and-agents.md', import.meta.url)),
  'utf8',
);

/** The browsers of the installed Playwright, which the SDK's tests run in. */
function bundled(): { name: string; browserVersion?: string }[] {
  let require = createRequire(import.meta.url);
  require = createRequire(require.resolve('@playwright/test/package.json'));
  require = createRequire(require.resolve('playwright/package.json'));
  const core = require.resolve('playwright-core/package.json');
  return JSON.parse(readFileSync(core.replace('package.json', 'browsers.json'), 'utf8')).browsers;
}

test.each([
  ['Chromium', 'chromium'],
  ['Firefox', 'firefox'],
  ['WebKit', 'webkit'],
])('the support page names the %s version that is tested', (engine, name) => {
  const version = bundled().find((browser) => browser.name === name)!.browserVersion!;
  // Chromium and Firefox by major version, WebKit by major and minor.
  const shown = version.split('.').slice(0, name === 'webkit' ? 2 : 1);
  expect(page).toMatch(new RegExp(`\\| ${engine} +\\| ${shown.join('\\.')} +\\|`));
});
