import { brief } from '@stephook/sdk/server';

// While `npx stephook dev` runs, briefs come from your pulled file instead of StepHook.
const endpoint = process.env.NODE_ENV === 'development' ? 'http://localhost:4319' : undefined;

export const GET = (request: Request) =>
  brief(request, { siteKey: 'sk_live_abc123', ...(endpoint && { endpoint }) });
