/**
 * A draft pulled to disk, run in a real browser with the test helper serving it: no dev server, no
 * change to the app, and nothing asked of StepHook.
 */
import { mkdtemp, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import type { Browser, Page } from 'playwright';
import { build } from 'rolldown';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { expectJourney, runJourney, serveLocalBundle } from '../src/testing';
import { browserType } from './engine.browser';

const SITE = 'use1_shop';

const quote = {
  id: 'get-quote',
  intent: 'check.quote',
  goal: { start: { marker: 'form' }, done: { marker: 'price' } },
  steps: [{ fill: 'zip', schema: { type: 'string' } }, { click: 'go' }],
};

/** What `stephook pull --drafts` writes: release 0, marked as a draft, never signed. */
const pulled = {
  site: SITE,
  environment: 'production',
  version: 0,
  configHash: 'ab'.repeat(32),
  draft: true,
  killed: { site: false, journeys: [] },
  journeys: [quote],
  catalogs: [],
  briefs: [],
  settings: { journeys: {} },
};

const html = (script: string) => `<!doctype html>
<form data-stephook-key="form" onsubmit="event.preventDefault();
  this.insertAdjacentHTML('afterend', '<p data-stephook-key=price>$40</p>')">
  <label>ZIP <input data-stephook-key="zip"></label>
  <button data-stephook-key="go">Go</button>
</form>
<script>${script}</script>`;

let browser: Browser;
let script: string;
let file: string;

beforeAll(async () => {
  const { output } = await build({
    input: 'page',
    plugins: [
      {
        name: 'page',
        resolveId: (id) => (id === 'page' ? id : null),
        load: (id) =>
          id === 'page'
            ? `import { stephook } from ${JSON.stringify(new URL('../src/browser.ts', import.meta.url).pathname)};
               window.stephook = stephook;
               stephook.init({ siteKey: ${JSON.stringify(SITE)} });`
            : null,
      },
    ],
    write: false,
    platform: 'browser',
    output: { format: 'iife', codeSplitting: false },
  });
  script = output[0].code;
  file = join(await mkdtemp(join(tmpdir(), 'stephook-local-')), 'bundle.json');
  await writeFile(file, JSON.stringify(pulled));
  browser = await browserType.launch();
}, 60_000);
afterAll(() => browser?.close());

/** A tab on the app at `origin`, with the page's only other requests recorded and refused. */
async function visit(origin: string) {
  const page: Page = await browser.newPage();
  const asked: string[] = [];
  await page.route(`${origin}/`, (route) =>
    route.fulfill({ contentType: 'text/html', body: html(script) }),
  );
  await serveLocalBundle(page, { file });
  page.on('request', (request) => {
    if (request.url() !== `${origin}/`) asked.push(request.url());
  });
  await page.route('https://cdn.stephook.com/**', (route) => route.abort());
  return { page, asked };
}

describe('a pulled draft', { timeout: 20_000 }, () => {
  it('runs on a page on this machine, and nothing is asked of StepHook', async () => {
    const { page, asked } = await visit('http://localhost:5173');
    await page.goto('http://localhost:5173/');
    const run = await runJourney(page, 'get-quote', { zip: '94110' });
    expectJourney(run).toComplete();
    expect(asked.filter((url) => new URL(url).hostname.endsWith('.stephook.com'))).toEqual([]);
    expect(asked).toContain('http://127.0.0.1:4319/bundle.json');
  });

  it('is ignored on any other host, which asks StepHook for the signed bundle', async () => {
    const { page, asked } = await visit('https://shop.example');
    await page.goto('https://shop.example/');
    await expect.poll(() => asked).toContain(`https://cdn.stephook.com/v1/${SITE}/bundle.json`);
    expect(asked).not.toContain('http://127.0.0.1:4319/bundle.json');
    await page.waitForTimeout(200);
    expect(
      await page.evaluate(() =>
        (
          window as never as { stephook: { journey(id: string): { perform(): Promise<unknown> } } }
        ).stephook
          .journey('get-quote')
          .perform(),
      ),
    ).toMatchObject({ status: 'not_run', error: { kind: 'not_registered' } });
  });

  it('fails in the test when the file is missing', async () => {
    const page = await browser.newPage();
    await expect(
      serveLocalBundle(page, { file: join(tmpdir(), 'no-such-bundle.json') }),
    ).rejects.toThrow(/ENOENT/);
    await page.close();
  });
});
