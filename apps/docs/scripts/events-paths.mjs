import { fileURLToPath } from 'node:url';

/** The published event format, and the page written from it. */
export const EVENT_FORMAT = fileURLToPath(
  new URL('../../../packages/protocol/schema/event.v1.json', import.meta.url),
);
export const EVENTS_PAGE = fileURLToPath(
  new URL('../src/content/docs/reference/events.md', import.meta.url),
);
