import { engine } from './engine';
import { createSettingsClient } from './settings';
import { createStephook } from './shell';

/** The SDK. The observer is not built yet, and the WebMCP driver registers no tool yet. */
export const stephook = createStephook({
  engine,
  createSettings: createSettingsClient,
  drivers: { webmcp: () => import('./drivers/webmcp').then(({ driver }) => driver) },
  hasPage: () => typeof document !== 'undefined',
});

export { defineJourney } from '@stephook/protocol';
export type * from '@stephook/protocol';
export type { EventHandler, SdkErrorEvent, SettingsRejectedEvent, StephookEvent } from './events';
export type { RejectReason, SettingsPublicKey } from './settings';
export type { InitOptions, Stephook } from './shell';
