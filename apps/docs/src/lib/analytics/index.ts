import { analyticsEnvironment, posthogKey } from './config';

// A build can name a key of its own, to try this on a laptop.
const testKey = import.meta.env.PUBLIC_POSTHOG_KEY as string | undefined;
const key = testKey ?? posthogKey;
const environment = analyticsEnvironment(location.hostname) ?? (testKey ? 'local' : undefined);

/** Which pages of the docs help people. Nothing here may get in the way of the page. */
export async function startAnalytics(): Promise<void> {
  if (!key || !environment) return;
  const [{ createAnalytics }, { openConsentSettings, startConsent }] = await Promise.all([
    import('./posthog'),
    import('./consent'),
  ]);
  const analytics = createAnalytics(key, environment);
  await startConsent((allowed) => analytics.choose(allowed));
  for (const button of document.querySelectorAll<HTMLButtonElement>('[data-cookie-settings]')) {
    button.hidden = false;
    button.addEventListener('click', openConsentSettings);
  }
}
