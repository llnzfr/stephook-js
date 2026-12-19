import { appendFileSync, existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import {
  intentLabel,
  intentLevels,
  intentWrites,
  intentObjects,
  intents,
  intentVerbs,
  parseIntent,
} from '../src';
import { intentSchema } from '../src/validate';

// Every value that has ever shipped. Appended to, never edited.
const releasedFile = new URL('../intents.released.txt', import.meta.url);

function released(): string[] {
  if (!existsSync(releasedFile)) return [];
  return readFileSync(releasedFile, 'utf8').split('\n').filter(Boolean);
}

if (process.env.RECORD_INTENTS) {
  const known = new Set(released());
  const added = intents.filter((intent) => !known.has(intent));
  appendFileSync(releasedFile, added.map((intent) => `${intent}\n`).join(''));
}

describe('the intent list', () => {
  it('keeps every released value (never rename or remove one)', () => {
    expect(released().filter((intent) => !intentSchema.safeParse(intent).success)).toEqual([]);
  });

  it('has every value recorded (run `pnpm --filter @stephook/protocol intents:record`)', () => {
    const known = new Set(released());
    expect(intents.filter((intent) => !known.has(intent))).toEqual([]);
  });

  it('has no duplicates', () => {
    expect(new Set(intents).size).toBe(intents.length);
  });

  it('uses snake_case segments, at most four of them', () => {
    for (const intent of intents) {
      expect(intent).toMatch(/^[a-z]+(_[a-z]+)*(\.[a-z]+(_[a-z]+)*){1,3}$/);
    }
  });

  it('reserves `other` for the fallback', () => {
    expect(Object.keys(intentObjects)).not.toContain('other');
    for (const verb of Object.keys(intentVerbs)) {
      expect(intents).toContain(`${verb}.other`);
    }
  });
});

describe('intentSchema', () => {
  it.each(['create.reservation', 'cancel.subscription.software', 'pay.other'])(
    'accepts %s',
    (intent) => {
      expect(intentSchema.parse(intent)).toBe(intent);
    },
  );

  it.each([
    'book',
    'create',
    'pay.location',
    'cancel.subscription.shampoo',
    'cancel.other.software',
  ])('rejects %s', (intent) => {
    expect(intentSchema.safeParse(intent).success).toBe(false);
  });
});

describe('helpers', () => {
  it('splits an intent into its parts', () => {
    expect(parseIntent('cancel.subscription.software')).toEqual({
      verb: 'cancel',
      object: 'subscription',
      qualifiers: ['software'],
    });
  });

  it('lists the levels an intent counts towards', () => {
    expect(intentLevels('cancel.subscription.software')).toEqual([
      'cancel',
      'cancel.subscription',
      'cancel.subscription.software',
    ]);
  });

  it('says whether an intent changes something', () => {
    expect(intentWrites('search.product')).toBe(false);
    expect(intentWrites('check.quote')).toBe(false);
    expect(intentWrites('create.order')).toBe(true);
    expect(intentWrites('sign_in.account')).toBe(true);
  });

  it('labels an intent in plain words', () => {
    expect(intentLabel('add.cart')).toBe('Add to cart');
    expect(intentLabel('cancel.subscription.software')).toBe('Cancel subscription (software)');
    expect(intentLabel('pay.other')).toBe('Pay something else');
  });
});
