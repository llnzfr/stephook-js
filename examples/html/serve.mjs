// A tiny static server for this page. It also fills in the script tag's VERSION and HASH from the
// SDK build in this repository, the way you would from the npm package you chose.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createServer } from 'node:http';
import { createRequire } from 'node:module';
import { dirname, join } from 'node:path';

const require = createRequire(import.meta.url);
const sdk = dirname(require.resolve('@stephook/sdk/package.json'));
const { version } = JSON.parse(readFileSync(join(sdk, 'package.json'), 'utf8'));
const script = readFileSync(join(sdk, 'dist/browser.global.js'));
const hash = `sha384-${createHash('sha384').update(script).digest('base64')}`;

const page = readFileSync(new URL('index.html', import.meta.url), 'utf8')
  .replace('@VERSION/', `@${version}/`)
  .replace('sha384-HASH', hash);
const app = readFileSync(new URL('app.js', import.meta.url));

const port = Number(process.env.PORT ?? 5301);
createServer((request, response) => {
  const { pathname } = new URL(request.url ?? '/', 'http://localhost');
  if (pathname === '/') {
    response.setHeader('content-type', 'text/html');
    response.end(page);
  } else if (pathname === '/app.js') {
    response.setHeader('content-type', 'text/javascript');
    response.end(app);
  } else {
    response.statusCode = 404;
    response.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log(`http://127.0.0.1:${port}`));
