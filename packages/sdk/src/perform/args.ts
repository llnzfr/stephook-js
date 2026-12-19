/** Checks a call's arguments before anything on the page is touched. The site checks them again. */
import type { ArgsSchema, JsonSchema } from '@stephook/protocol';
import type { CallError } from './result';

const wrong = (argument: string, message: string): CallError => ({
  kind: 'invalid_arguments',
  argument,
  message,
});

/** What is wrong with one value, or nothing. Only the keywords an input field can have. */
function problem(value: unknown, schema: JsonSchema): string | undefined {
  if (typeof value === 'object') return 'must be one value, not a list or an object';
  const text = String(value);
  if (schema.enum && !schema.enum.some((each) => String(each) === text)) {
    return `must be one of: ${schema.enum.join(', ')}`;
  }
  const { type, pattern, minLength = 0, maxLength = Infinity } = schema;
  if (type === 'boolean' && !/^(true|false)$/.test(text)) return 'must be true or false';
  if (type === 'number' || type === 'integer') {
    const { minimum = -Infinity, maximum = Infinity } = schema;
    const number = text.trim() === '' ? NaN : Number(text);
    if (!Number.isFinite(number)) return 'must be a number';
    if (type === 'integer' && !Number.isInteger(number)) return 'must be a whole number';
    if (number < minimum) return `must be at least ${minimum}`;
    if (number > maximum) return `must be at most ${maximum}`;
  }
  if (pattern !== undefined && !new RegExp(pattern, 'u').test(text)) {
    return `must match the pattern ${pattern}`;
  }
  if (text.length < minLength) return `must have at least ${minLength} characters`;
  if (text.length > maxLength) return `must have at most ${maxLength} characters`;
  return undefined;
}

export type Args = Record<string, unknown>;

/** `isPast` says whether a step is behind the run already, so its argument may be left out. */
export function checkArgs(
  input: unknown,
  schema: ArgsSchema,
  isPast: (step: string) => boolean,
): { args: Args } | { error: CallError } {
  const args: Args = {};
  if (typeof input === 'object' && input !== null) {
    for (const [name, value] of Object.entries(input)) {
      if (!Object.hasOwn(schema.properties, name)) {
        return { error: wrong(name, `There is no argument "${name}".`) };
      }
      // Some agents send null for an argument they leave out.
      if (value === undefined || value === null) continue;
      const why = problem(value, schema.properties[name]!);
      if (why !== undefined) return { error: wrong(name, `"${name}" ${why}.`) };
      args[name] = value;
    }
  }
  for (const name of schema.required) {
    if (args[name] === undefined && !isPast(name)) {
      return { error: wrong(name, `"${name}" is required.`) };
    }
  }
  return { args };
}
