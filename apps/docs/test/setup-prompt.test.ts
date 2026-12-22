import { readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import { CLI_REFERENCE, SETUP_PROMPT_SAMPLE } from '../scripts/events-paths.mjs';

const { SETUP_GUIDE, SETUP_GUIDE_VERSION } = await import(/* @vite-ignore */ CLI_REFERENCE);
const sample = readFileSync(SETUP_PROMPT_SAMPLE, 'utf8');
const page = readFileSync(
  new URL('../src/content/docs/guides/set-up-with-your-agent.mdx', import.meta.url),
  'utf8',
);

test('the prompt to copy is the one the MCP server gives (run `pnpm --filter @stephook/docs setup-prompt`)', () => {
  expect(sample).toBe(SETUP_GUIDE);
  expect(sample).toContain(`Setup guide, version ${SETUP_GUIDE_VERSION}.`);
});

test('the guide shows that file whole, and names no agent it was not recorded with', () => {
  expect(page).toContain("samples/setup-prompt.md?raw'");
  expect(page).toContain('<Code code={setupPrompt}');
  // One recorded run is what lets a page say an agent works with this.
  expect(page).not.toMatch(/works with (Claude|Cursor|Copilot|Codex|Gemini)/i);
});
