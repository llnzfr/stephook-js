// The spike's page and recorder. Run with `node server.mjs [port]` and open
// http://localhost:4300/?label=<who> (see README.md). Each visit is one line in sessions.jsonl.
import { appendFileSync, readFileSync } from 'node:fs';
import { createServer } from 'node:http';

const port = Number(process.argv[2] ?? 4300);
const file = (name) => readFileSync(new URL(name, import.meta.url));
const out = new URL('./sessions.jsonl', import.meta.url);

/** What only the server sees: signed identity (Web Bot Auth) and the user agent as sent. */
const headersOf = ({ headers }) => ({
  userAgent: headers['user-agent'] ?? '',
  signatureAgent: headers['signature-agent'] ?? null,
  signed: headers['signature-input'] !== undefined && headers.signature !== undefined,
});

const visits = new Map();

createServer((request, response) => {
  const url = new URL(request.url, `http://${request.headers.host}`);
  if (request.method === 'GET' && url.pathname === '/') {
    visits.set(request.socket.remoteAddress, headersOf(request));
    response.writeHead(200, { 'content-type': 'text/html' }).end(file('./page.html'));
  } else if (request.method === 'GET' && url.pathname === '/signals.js') {
    response.writeHead(200, { 'content-type': 'text/javascript' }).end(file('./signals.js'));
  } else if (request.method === 'POST' && url.pathname === '/record') {
    let body = '';
    request.on('data', (chunk) => (body += chunk));
    request.on('end', () => {
      const page = JSON.parse(body);
      const server = visits.get(request.socket.remoteAddress) ?? headersOf(request);
      appendFileSync(out, `${JSON.stringify({ ...page, server, at: new Date().toISOString() })}\n`);
      response.writeHead(204).end();
    });
  } else {
    response.writeHead(404).end();
  }
}).listen(port, () => console.log(`Spike page on http://localhost:${port}/?label=human-mouse`));
