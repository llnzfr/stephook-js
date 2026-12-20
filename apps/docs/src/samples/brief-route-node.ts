import { createServer } from 'node:http';
import { brief } from '@stephook/sdk/server';

createServer(async (incoming, outgoing) => {
  // Node's own server has no Request and Response, so make one and write the other out.
  const request = new Request(`https://${incoming.headers.host}${incoming.url}`, {
    method: incoming.method,
    headers: incoming.headers as Record<string, string>,
  });
  const response = await brief(request, { siteKey: 'sk_live_abc123', prefix: '/steps' });
  outgoing.writeHead(response.status, Object.fromEntries(response.headers));
  outgoing.end(await response.text());
}).listen(3000);
