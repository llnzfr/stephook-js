import { describe, expect, it } from 'vitest';
import { differences, normalise } from './api-report.mjs';

describe('normalise', () => {
  it('sorts the members of a literal union in an array', () => {
    expect(normalise('verbs: ("search" | "view" | "check")[];')).toBe(
      'verbs: ("check" | "search" | "view")[];',
    );
  });
  it('gives the same text whatever order the members came in', () => {
    const a = normalise('x: ("view" | "check" | "create")[]');
    const b = normalise('x: ("check" | "create" | "view")[]');
    expect(a).toBe(b);
  });
  it('sorts a run of one-line members', () => {
    const a = normalise(
      '{\n    [x: `view.list.${string}`]: `view.list.${string}`;\n    [x: `search.cart.${string}`]: `search.cart.${string}`;\n}',
    );
    const b = normalise(
      '{\n    [x: `search.cart.${string}`]: `search.cart.${string}`;\n    [x: `view.list.${string}`]: `view.list.${string}`;\n}',
    );
    expect(a).toBe(b);
  });
  it('sorts quoted members, and still sees one that was added', () => {
    const a = normalise('{\n    "b": "b";\n    "a": "a";\n}');
    const b = normalise('{\n    "a": "a";\n    "b": "b";\n}');
    expect(a).toBe(b);
    expect(
      differences(a, normalise('{\n    "a": "a";\n    "b": "b";\n    "c": "c";\n}')),
    ).not.toHaveLength(0);
  });
  it('treats Windows and Unix line endings alike', () => {
    expect(normalise('{\r\n    "b": "b";\r\n    "a": "a";\r\n}')).toBe(
      normalise('{\n    "a": "a";\n    "b": "b";\n}'),
    );
  });
  it('leaves other text alone', () => {
    const text = 'export type A = "b" | "a";\nexport function f(x: (string | number)[]): void;';
    expect(normalise(text)).toBe(text);
  });
  it('still sees a member that was added or removed', () => {
    const before = normalise('("a" | "b")[]');
    const after = normalise('("a" | "b" | "c")[]');
    expect(differences(before, after)).toEqual(['- ("a" | "b")[]', '+ ("a" | "b" | "c")[]']);
  });
});
