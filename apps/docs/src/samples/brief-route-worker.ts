import { brief } from '@stephook/sdk/server';

export default {
  fetch(request: Request): Promise<Response> | Response {
    const { pathname } = new URL(request.url);
    if (pathname.startsWith('/steps/')) {
      return brief(request, { siteKey: 'sk_live_abc123', prefix: '/steps' });
    }
    return new Response('Not found', { status: 404 });
  },
};
