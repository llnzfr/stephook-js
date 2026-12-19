// Writes the events reference page from the published event format. The page is committed, and a
// test fails when it is out of date.
import { readFileSync, writeFileSync } from 'node:fs';
import { eventsPage } from './events.mjs';
import { EVENT_FORMAT, EVENTS_PAGE } from './events-paths.mjs';

writeFileSync(
  EVENTS_PAGE,
  await eventsPage(JSON.parse(readFileSync(EVENT_FORMAT, 'utf8')), EVENTS_PAGE),
);
