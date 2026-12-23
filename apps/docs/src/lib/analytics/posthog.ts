import posthog from 'posthog-js/dist/module.slim.no-external';
import { posthogPath } from './config';

/** What the docs tell PostHog. The choice is `undefined` while the visitor hasn't made one. */
export interface Analytics {
  choose(allowed: boolean): void;
}

/** A link to a journey can carry its answers after the `#`, so no address keeps that part. */
const withoutFragment = (value: unknown) =>
  typeof value === 'string' && /^https?:/.test(value) ? value.replace(/#.*$/s, '') : value;
const clean = (properties: Record<string, unknown> = {}) =>
  Object.fromEntries(
    Object.entries(properties).map(([key, value]) => [key, withoutFragment(value)]),
  );

/**
 * PostHog for the docs: page views and nothing else. Until `choose`, it sends and stores
 * nothing. After a no it counts the visit without cookies.
 */
export function createAnalytics(key: string, environment: string): Analytics {
  posthog.init(key, {
    api_host: `${location.origin}${posthogPath}`,
    ui_host: 'https://us.posthog.com',
    cookieless_mode: 'on_reject',
    // In a cookie, so stephook.com and docs.stephook.com hold the same choice.
    opt_out_capturing_persistence_type: 'cookie',
    capture_pageview: true,
    capture_pageleave: true,
    autocapture: false,
    rageclick: false,
    capture_dead_clicks: false,
    capture_heatmaps: false,
    capture_performance: false,
    capture_exceptions: false,
    disable_session_recording: true,
    disable_surveys: true,
    disable_external_dependency_loading: true,
    advanced_disable_flags: true,
    before_send: (event) =>
      event && {
        ...event,
        properties: { ...clean(event.properties), environment, surface: 'docs' },
        ...(event.$set && { $set: clean(event.$set) }),
        ...(event.$set_once && { $set_once: clean(event.$set_once) }),
      },
  });
  return {
    choose(allowed) {
      // Only a change: the same answer again would be counted as a new one.
      if (posthog.get_explicit_consent_status() === (allowed ? 'granted' : 'denied')) return;
      if (allowed) posthog.opt_in_capturing({ captureEventName: false });
      else posthog.opt_out_capturing();
    },
  };
}
