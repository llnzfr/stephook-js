import { writeFileSync } from 'node:fs';
import { buildJsonSchema } from '../dist/validate.js';

writeFileSync(
  new URL('../schema/journey.v0.json', import.meta.url),
  `${JSON.stringify(buildJsonSchema(), null, 2)}\n`,
);
