// Writes the journey format reference page from the published journey format. The page is
// committed, and a test fails when it is out of date.
import { readFileSync, writeFileSync } from 'node:fs';
import { journeyFormatPage } from './journey-format.mjs';
import { JOURNEY_FORMAT, JOURNEY_FORMAT_PAGE } from './events-paths.mjs';

writeFileSync(
  JOURNEY_FORMAT_PAGE,
  await journeyFormatPage(JSON.parse(readFileSync(JOURNEY_FORMAT, 'utf8')), JOURNEY_FORMAT_PAGE),
);
