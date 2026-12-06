// Tests for `asserts` used as an ordinary type identifier rather than an
// assertion-predicate keyword (`asserts <name>` / `asserts <name> is T`).
// In TypeScript, `asserts` is contextual and introduces an assertion predicate
// only when followed by an identifier (or `this`) with no line terminator.

type asserts = number;

const x: asserts = 1;

function makeArr(): readonly asserts[] {
  const arr: readonly asserts[] = [1, 2];
  return arr;
}

interface Holder {
  a: asserts;
  b: number;
}

// Line terminator after `asserts` keeps it as a type name rather than starting
// an assertion predicate on the next property name.
// prettier-ignore
interface MultiLineHolder {
  a: asserts
  b: number;
}

function makeHolders(): [Holder, MultiLineHolder] {
  return [
    { a: 1, b: 2 },
    { a: 3, b: 4 },
  ];
}

// Assertion signatures themselves continue to parse as predicates.
declare function assertNum(v: unknown): asserts v is asserts;

function useAssertNum(v: string | number): number {
  assertNum(v);
  return v;
}

export { x, makeArr, makeHolders, useAssertNum };
