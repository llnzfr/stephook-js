/* global Headers, Request, Response, URL, console */
/**
 * What `brief()` must do, written against nothing but web standards, so the same file runs in
 * Vitest on Node and as a plain script on Bun or Deno: `bun test/server-brief.cases.mjs`.
 */
const TEXT = '# Book an appointment\n\nThis page describes tasks on salon.example.\n';
const ENDPOINT = 'https://briefs.test/v1';

/** Stands in for StepHook: counts what it is asked, and answers as it is set to. */
function upstream() {
  const state = { calls: [], mode: 'ok', etag: '"v1"', text: TEXT };
  state.fetch = async (input, init = {}) => {
    const url = String(input);
    const asked = new Headers(init.headers).get('If-None-Match');
    state.calls.push({ url, asked });
    if (state.mode === 'down') throw new TypeError('fetch failed');
    if (state.mode === 'error') return new Response('oops', { status: 503 });
    if (state.mode === 'gone' || !url.endsWith('/briefs/book')) {
      return new Response('', { status: 404 });
    }
    if (asked === state.etag) return new Response(null, { status: 304 });
    return new Response(state.text, { status: 200, headers: { ETag: state.etag } });
  };
  return state;
}

const equal = (actual, expected, what) => {
  if (actual !== expected) {
    throw new Error(`${what}: expected ${JSON.stringify(expected)}, got ${JSON.stringify(actual)}`);
  }
};

export const cases = {
  async 'serves the brief as plain text, with its ETag'({ brief, get, stephook }) {
    const response = await get('/steps/book');
    equal(response.status, 200, 'status');
    equal(response.headers.get('Content-Type'), 'text/plain; charset=utf-8', 'type');
    equal(response.headers.get('Cache-Control'), 'public, max-age=60', 'cache');
    equal(response.headers.get('ETag'), '"v1"', 'etag');
    equal(response.headers.get('X-Content-Type-Options'), 'nosniff', 'nosniff');
    equal(await response.text(), TEXT, 'body');
    equal(stephook.calls[0].url, `${ENDPOINT}/use1_abc/briefs/book`, 'asked');
    equal(brief.length, 2, 'takes a request and options');
  },

  async 'answers HEAD with the headers and no body'({ get }) {
    const response = await get('/steps/book', { method: 'HEAD' });
    equal(response.status, 200, 'status');
    equal(response.headers.get('ETag'), '"v1"', 'etag');
    equal(await response.text(), '', 'body');
  },

  async 'asks StepHook once within the time a brief is kept'({ get, stephook }) {
    await get('/steps/book');
    await get('/steps/book');
    equal(stephook.calls.length, 1, 'calls');
  },

  async 'asks once for calls that come together'({ get, stephook }) {
    const all = await Promise.all([get('/steps/book'), get('/steps/book'), get('/steps/book')]);
    equal(all.map(({ status }) => status).join(), '200,200,200', 'statuses');
    equal(stephook.calls.length, 1, 'calls');
  },

  async 'asks again with If-None-Match, and keeps its copy on 304'({ get, stephook, later }) {
    await get('/steps/book');
    later(61);
    const response = await get('/steps/book');
    equal(stephook.calls.length, 2, 'calls');
    equal(stephook.calls[1].asked, '"v1"', 'If-None-Match');
    equal(response.status, 200, 'status');
    equal(await response.text(), TEXT, 'body');
    // The 304 counts as a fresh answer.
    await get('/steps/book');
    equal(stephook.calls.length, 2, 'calls after');
  },

  async 'serves a new text once StepHook has one'({ get, stephook, later }) {
    await get('/steps/book');
    stephook.etag = '"v2"';
    stephook.text = '# Changed\n';
    later(61);
    const response = await get('/steps/book');
    equal(response.headers.get('ETag'), '"v2"', 'etag');
    equal(await response.text(), '# Changed\n', 'body');
  },

  async 'answers 304 to a reader that has the same copy'({ get }) {
    const response = await get('/steps/book', { headers: { 'If-None-Match': '"v1"' } });
    equal(response.status, 304, 'status');
    equal(await response.text(), '', 'body');
    equal(
      (await get('/steps/book', { headers: { 'If-None-Match': '"v0"' } })).status,
      200,
      'other',
    );
  },

  async 'serves the last good copy when StepHook fails'({ get, stephook, later }) {
    await get('/steps/book');
    for (const mode of ['down', 'error']) {
      stephook.mode = mode;
      later(61);
      const response = await get('/steps/book');
      equal(response.status, 200, `status when ${mode}`);
      equal(await response.text(), TEXT, `body when ${mode}`);
    }
  },

  async 'answers 502 when StepHook fails and there is no copy'({ get, stephook }) {
    stephook.mode = 'down';
    equal((await get('/steps/book')).status, 502, 'status');
    // It asks again at once when StepHook is back.
    stephook.mode = 'ok';
    equal((await get('/steps/book')).status, 200, 'status after');
  },

  async 'answers 404 for a brief StepHook does not have, and remembers it'({ get, stephook }) {
    equal((await get('/steps/nope')).status, 404, 'status');
    equal((await get('/steps/nope')).status, 404, 'status again');
    equal(stephook.calls.length, 1, 'calls');
  },

  async 'stops serving a brief that was switched off'({ get, stephook, later }) {
    await get('/steps/book');
    stephook.mode = 'gone';
    later(61);
    equal((await get('/steps/book')).status, 404, 'status');
    stephook.mode = 'down';
    later(61);
    equal((await get('/steps/book')).status, 404, 'no old copy comes back');
  },

  async 'answers 404 without asking for a path that is no brief'({ get, stephook }) {
    const paths = ['/steps', '/steps/book/more', '/other/book', '/steps/Book', '/steps/a.b'];
    for (const path of paths) equal((await get(path)).status, 404, path);
    equal((await get(`/steps/${'a'.repeat(65)}`)).status, 404, 'long slug');
    equal(stephook.calls.length, 0, 'calls');
  },

  async 'reads the slug after a longer prefix, or after the first segment with none'({
    get,
    stephook,
  }) {
    equal((await get('/for/agents/book', {}, { prefix: '/for/agents/' })).status, 200, 'long');
    equal((await get('/agents/book', {}, { prefix: '/for/agents' })).status, 404, 'short');
    equal((await get('/anything/book/', {}, { prefix: undefined })).status, 200, 'default');
    equal((await get('/book', {}, { prefix: undefined })).status, 404, 'one segment');
    equal(stephook.calls.length, 1, 'calls');
  },

  async 'answers 405 to any other method'({ get, stephook }) {
    const response = await get('/steps/book', { method: 'POST', body: 'x' });
    equal(response.status, 405, 'status');
    equal(response.headers.get('Allow'), 'GET, HEAD', 'allow');
    equal(stephook.calls.length, 0, 'calls');
  },

  async 'keeps the time a brief is served for as set'({ get, stephook, later }) {
    const response = await get('/steps/book', {}, { ttlSeconds: 5 });
    equal(response.headers.get('Cache-Control'), 'public, max-age=5', 'cache');
    later(6);
    await get('/steps/book', {}, { ttlSeconds: 5 });
    equal(stephook.calls.length, 2, 'calls');
  },

  async 'takes an endpoint written with a slash at its end'({ get, stephook }) {
    await get('/steps/book', {}, { endpoint: `${ENDPOINT}//` });
    equal(stephook.calls[0].url, `${ENDPOINT}/use1_abc/briefs/book`, 'asked');
  },

  async 'works as the fetch handler of a worker'({ brief, stephook }) {
    const worker = {
      fetch: (request) => brief(request, { siteKey: 'use1_abc', endpoint: ENDPOINT }),
    };
    const response = await worker.fetch(new Request('https://salon.example/steps/book'));
    equal(await response.text(), TEXT, 'body');
    equal(stephook.calls.length, 1, 'calls');
  },
};

/** Runs one case with a fresh memory, a stand-in for StepHook and a clock that can be moved. */
export async function run(name, { brief, clearBriefs }) {
  const realFetch = globalThis.fetch;
  const realNow = Date.now;
  const stephook = upstream();
  let ahead = 0;
  clearBriefs();
  globalThis.fetch = stephook.fetch;
  Date.now = () => realNow() + ahead;
  try {
    await cases[name]({
      brief,
      stephook,
      later: (seconds) => void (ahead += seconds * 1000),
      get: (path, init = {}, options = {}) =>
        brief(new Request(`https://salon.example${path}`, init), {
          siteKey: 'use1_abc',
          prefix: '/steps',
          endpoint: ENDPOINT,
          ...options,
        }),
    });
  } finally {
    globalThis.fetch = realFetch;
    Date.now = realNow;
  }
}

// As a script, on any runtime: run every case against the built package.
const main = globalThis.process?.argv?.[1] ?? globalThis.Deno?.mainModule ?? '';
if (main.endsWith('server-brief.cases.mjs')) {
  const server = await import(new URL('../dist/server.js', import.meta.url).href);
  for (const name of Object.keys(cases)) await run(name, server);
  console.log(`ok ${Object.keys(cases).length}`);
}
