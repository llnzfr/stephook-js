import { brief } from '@stephook/sdk/server';

export const GET = (request: Request) => brief(request, { siteKey: 'us1_abc123' });
