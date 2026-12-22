import { afterEach, describe, expect, it, vi } from 'vitest';
import { createDraw } from '../src/experiment';

const ids = ['a', 'b', 'c'];

/** A tab's storage, or one that is blocked. */
function storage(blocked = false) {
  const kept = new Map<string, string>();
  const check = () => {
    if (blocked) throw new DOMException('Blocked', 'SecurityError');
  };
  vi.stubGlobal('sessionStorage', {
    getItem: (key: string) => (check(), kept.get(key) ?? null),
    setItem: (key: string, value: string) => (check(), void kept.set(key, value)),
  });
  return kept;
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

describe("a visit's variant", () => {
  it('is drawn evenly', () => {
    storage();
    const random = vi.spyOn(Math, 'random');
    const drawn = [0, 0.34, 0.67, 0.999].map((value, index) => {
      random.mockReturnValue(value);
      return createDraw()(`journey-${index}`, ids);
    });
    expect(drawn).toEqual(['a', 'b', 'c', 'c']);
  });

  it('stays the same on the page and on the next one', () => {
    const kept = storage();
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const draw = createDraw();
    expect(draw('get-quote', ids)).toBe('b');
    random.mockReturnValue(0);
    expect(draw('get-quote', ids)).toBe('b');
    expect(createDraw()('get-quote', ids)).toBe('b');
    expect([...kept]).toEqual([['stephook.variant.get-quote', 'b']]);
  });

  it('is drawn again for another experiment', () => {
    storage();
    vi.spyOn(Math, 'random').mockReturnValue(0);
    const draw = createDraw();
    draw('get-quote', ids);
    expect(draw('get-quote', ['x', 'y'])).toBe('x');
  });

  it('holds for the page where storage is blocked', () => {
    storage(true);
    const random = vi.spyOn(Math, 'random').mockReturnValue(0.5);
    const draw = createDraw();
    expect(draw('get-quote', ids)).toBe('b');
    random.mockReturnValue(0);
    expect(draw('get-quote', ids)).toBe('b');
  });
});
