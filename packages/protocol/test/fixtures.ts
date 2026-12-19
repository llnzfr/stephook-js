import { readFileSync } from 'node:fs';
import buyPolicy from './fixtures/demo/buy-policy';
import chooseCover from './fixtures/demo/choose-cover';
import getQuote from './fixtures/demo/get-quote';

export { buyPolicy, chooseCover, getQuote };
export const demos = [getQuote, chooseCover, buyPolicy];

export const invalid = (name: string): unknown =>
  JSON.parse(readFileSync(new URL(`./fixtures/invalid/${name}.json`, import.meta.url), 'utf8'));

/** A copy of `value` without the given fields. */
export function omit<T extends object, K extends keyof T>(value: T, ...keys: K[]): Omit<T, K> {
  const copy = { ...value };
  for (const key of keys) delete copy[key];
  return copy;
}
