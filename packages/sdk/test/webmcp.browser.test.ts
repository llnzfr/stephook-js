/** The whole SDK in a real browser: an agent calls the tool, the driver acts, the observer follows. */
import type { Browser } from 'playwright';
import { build } from 'rolldown';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { CallResult } from '../src/perform/result';
import { browserType } from './engine.browser';

const journey = {
  id: 'get-quote',
  intent: 'check.quote',
  tool: { name: 'get_quote', description: 'Get a quote' },
  expose: ['webmcp'],
  goal: { start: { marker: 'form' }, done: { marker: 'result' } },
  steps: [
    { fill: 'zip', schema: { type: 'string', description: 'ZIP code' } },
    { choose: 'plan', schema: { type: 'string', description: 'Plan' } },
    { click: 'send' },
    { read: 'price' },
  ],
};

/** Below the fold, with its radio buttons hidden behind styled labels, as many sites have them. */
const shop = `<!doctype html><body>
  <div style="height: 2000px">Car insurance</div>
  <form data-stephook-key="form" novalidate>
    <label>ZIP <input data-stephook-key="zip" aria-describedby="zip-error"></label>
    <p id="zip-error"></p>
    <fieldset data-stephook-key="plan"><legend>Plan</legend>
      <label><input style="display: none" type="radio" name="plan" value="basic">Basic</label>
      <label><input style="display: none" type="radio" name="plan" value="full">Full</label>
    </fieldset>
    <button data-stephook-key="send">Send</button>
  </form>
  <script>
    const $ = (marker) => document.querySelector('[data-stephook-key=' + marker + ']');
    $('form').onsubmit = (event) => {
      event.preventDefault();
      const ok = /^\\d{5}$/.test($('zip').value);
      $('zip').setAttribute('aria-invalid', String(!ok));
      document.getElementById('zip-error').textContent = ok ? '' : 'Enter a 5-digit ZIP code.';
      if (!ok) return;
      const plan = new FormData($('form')).get('plan');
      $('form').outerHTML =
        '<b data-stephook-key="price">' + plan + ': $82</b><p data-stephook-key="result">Done</p>';
    };
  </script>`;

let browser: Browser;
let script: string;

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
               window.stephook = stephook;`
            : null,
      },
    ],
    write: false,
    output: { format: 'iife', codeSplitting: false },
  });
  script = output[0].code;
  browser = await browserType.launch();
  // The first page in an engine is the slow one. Pay for it here, not in the first test.
  await (await browser.newPage()).close();
}, 60_000);
afterAll(() => browser?.close());

async function open() {
  const page = await browser.newPage({ viewport: { width: 800, height: 600 } });
  await page.route('https://shop.example/**', (route) =>
    route.fulfill({ contentType: 'text/html', body: shop }),
  );
  await page.goto('https://shop.example/');
  await page.addScriptTag({ content: script });
  await page.evaluate(
    (the) =>
      new Promise<void>((resolve) => {
        const { stephook } = window as unknown as {
          stephook: { on(type: string, handler: () => void): void; init(options: object): void };
        };
        stephook.on('tool_registered', resolve);
        stephook.init({ journeys: [the] });
      }),
    journey,
  );
  const call = (input: object) =>
    page.evaluate(async (args) => {
      const agent = (document as unknown as { modelContext: Agent }).modelContext;
      const [tool] = await agent.getTools();
      return JSON.parse(await agent.executeTool(tool, args)) as CallResult;
    }, input);
  return { page, call };
}

interface Agent {
  getTools(): Promise<unknown[]>;
  executeTool(tool: unknown, input: object): Promise<string>;
}

describe('an agent calling the tool', () => {
  it('is told what the site refused, then gets the price', async () => {
    const { call } = await open();
    expect(await call({ zip: '941', plan: 'full' })).toMatchObject({
      status: 'rejected',
      error: { argument: 'zip', message: 'Enter a 5-digit ZIP code.' },
    });
    expect(await call({ zip: '94103', plan: 'full' })).toEqual({
      status: 'completed',
      goal: 'met',
      results: { price: 'full: $82' },
    });
  });

  it('ignores a hidden copy of a field, and waits while a visible one is there', async () => {
    const { page, call } = await open();
    await page.evaluate(() =>
      document.body.insertAdjacentHTML(
        'afterbegin',
        '<input data-stephook-key="plan" hidden><input data-stephook-key="zip" id="copy">',
      ),
    );
    const answer = call({ zip: '94103', plan: 'basic' });
    await page.waitForTimeout(400);
    const values = await page
      .locator('[data-stephook-key=zip]')
      .evaluateAll((all) => all.map((each) => (each as HTMLInputElement).value));
    expect(values).toEqual(['', '']);
    await page.evaluate(() => document.getElementById('copy')!.remove());
    expect(await answer).toMatchObject({ status: 'completed', goal: 'met' });
  });

  it('can do nothing while a banner covers the page, and goes on once it is gone', async () => {
    const { page, call } = await open();
    await page.evaluate(() => {
      const banner = document.createElement('div');
      banner.id = 'banner';
      banner.style.cssText = 'position: fixed; inset: 0; background: white';
      document.body.append(banner);
    });
    const answer = call({ zip: '94103', plan: 'basic' });
    await page.waitForTimeout(400);
    expect(await page.inputValue('[data-stephook-key=zip]')).toBe('');
    await page.evaluate(() => document.getElementById('banner')!.remove());
    expect(await answer).toMatchObject({ status: 'completed', goal: 'met' });
  });
});
