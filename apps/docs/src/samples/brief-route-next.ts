import { brief } from '@stephook/sdk/server';

export const GET = (request: Request) => brief(request, { siteKey: 'sk_live_abc123' });
