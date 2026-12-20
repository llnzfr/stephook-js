import { brief } from '@stephook/sdk/server';

export const prerender = false;

export const GET = ({ request }: { request: Request }) =>
  brief(request, { siteKey: 'sk_live_abc123' });
