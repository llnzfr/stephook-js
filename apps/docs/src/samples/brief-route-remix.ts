import { brief } from '@stephook/sdk/server';

export const loader = ({ request }: { request: Request }) =>
  brief(request, { siteKey: 'sk_live_abc123' });
