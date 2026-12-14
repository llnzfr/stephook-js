import { readFileSync } from 'node:fs';
import buyPolicy from './fixtures/demo/buy-policy';
import chooseCover from './fixtures/demo/choose-cover';
import getQuote from './fixtures/demo/get-quote';

export { buyPolicy, chooseCover, getQuote };
export const demos = [getQuote, chooseCover, buyPolicy];

export const invalid = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`./fixtures/invalid/${name}.json`, import.meta.url), 'utf8'));
