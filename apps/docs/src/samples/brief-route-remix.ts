import { brief } from '@stephook/sdk/server';

export const loader = ({ request }: { request: Request }) =>
  brief(request, { siteKey: 'us1_abc123' });
