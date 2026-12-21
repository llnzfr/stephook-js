// The "book a visit" page from ../html, plus its brief at /steps/book. The brief is written from
// the fixtures the way StepHook writes it, so the agent reads the real format. In production the
// page's own server calls `brief()` from `@stephook/sdk/server` instead.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer, type Server } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';
import { renderBrief } from '@stephook/protocol';

const require = createRequire(import.meta.url);
const sdk = dirname(require.resolve('@stephook/sdk/package.json'));
const { version } = JSON.parse(readFileSync(join(sdk, 'package.json'), 'utf8'));
const hash = `sha384-${createHash('sha384')
  .update(readFileSync(join(sdk, 'dist/browser.global.js')))
  .digest('base64')}`;
const read = (path: string) => readFileSync(new URL(path, import.meta.url), 'utf8');
const json = (path: string) => JSON.parse(read(path));

export const port = Number(process.env.PORT ?? 5302);
export const host = `127.0.0.1:${port}`;

const written = renderBrief(json('fixtures/brief.json'), [json('fixtures/book-visit.json')], {
  host,
});
if (!written.ok) throw new Error(JSON.stringify(written.errors));
const markdown = written.markdown;

const page = read('../html/index.html')
  .replace('@VERSION/', `@${version}/`)
  .replace('sha384-HASH', hash);
const app = read('../html/app.js');

export function start() {
  const server = createServer((request, response) => {
    const { pathname } = new URL(request.url ?? '/', `http://${host}`);
    const send = (type: string, body: string, status = 200) => {
      response.writeHead(status, { 'content-type': type });
      response.end(body);
    };
    if (pathname === '/') send('text/html', page);
    else if (pathname === '/app.js') send('text/javascript', app);
    else if (pathname === '/steps/book') send('text/plain; charset=utf-8', markdown);
    else send('text/plain', 'Not found', 404);
  });
  return new Promise<Server>((resolve) => server.listen(port, '127.0.0.1', () => resolve(server)));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  await start();
  console.log(`http://${host}  (brief: http://${host}/steps/book)`);
}
