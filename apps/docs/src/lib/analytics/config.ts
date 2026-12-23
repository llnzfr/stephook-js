/**
 * The PostHog project's key. It is public: it can only send events. While it
 * is empty nothing is loaded, sent or stored, and nobody is asked anything.
 */
export const posthogKey = '';

/** PostHog, through our own distributions. */
export const posthogPath = '/ph';

/** Every event says where it is from. Anywhere else, a laptop included, sends nothing. */
export function analyticsEnvironment(hostname: string): 'production' | 'staging' | undefined {
  if (/^([a-z-]+\.)?staging\.stephook\.com$/.test(hostname)) return 'staging';
  if (/^((www|docs|app)\.)?stephook\.com$/.test(hostname)) return 'production';
  return undefined;
}
