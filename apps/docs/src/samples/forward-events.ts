import { stephook } from '@stephook/sdk/browser';

// Stands in for your own analytics client.
declare const analytics: { track(name: string, properties: Record<string, unknown>): void };

// Send every journey event to your own analytics. Subscribe before `init`, so you also hear
// anything that goes wrong while it starts.
stephook.on('event', ({ type, journeyId, at }) => {
  analytics.track(`stephook_${type}`, { journeyId, at });
});
