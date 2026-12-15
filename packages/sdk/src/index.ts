import { engine } from './engine';
import { lazyObserver } from './observer/lazy';
import { createSettingsClient } from './settings';
import { createStephook } from './shell';

const observer = lazyObserver(() => import('./observer').then((each) => each.createObserver()));

/** The SDK. The WebMCP driver registers no tool yet. */
export const stephook = createStephook({
  engine,
  observer,
  createSettings: createSettingsClient,
  drivers: {
    async webmcp() {
      // No agent can act on a journey before something observes it.
      await observer.ready();
      return (await import('./drivers/webmcp')).driver;
    },
  },
  hasPage: () => typeof document !== 'undefined',
});

export { defineJourney } from '@stephook/protocol';
export type * from '@stephook/protocol';
export type { EventHandler, SdkErrorEvent, SettingsRejectedEvent, StephookEvent } from './events';
export type { RejectReason, SettingsPublicKey } from './settings';
export type { InitOptions, Stephook } from './shell';
