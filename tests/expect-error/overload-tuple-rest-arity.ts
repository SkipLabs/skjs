// Tests for overload subtyping arity coverage with fixed-length tuple rest
// parameters (`...args: readonly [A, B]`).

// 1. Overloaded source whose first overload has a 1-element tuple rest
// (effective max arity 1) and whose second overload handles 2 arguments with
// an incompatible return type: assigning to a 2-arg target returning string is
// unsound (calling with 2 args dispatches to overload 2 and returns number).
interface OverloadedTupleRest1 {
  (...args: readonly [string]): string;
  (a: string, b: number): number;
}
export function testTupleRestSourceToPlainTarget(
  f: OverloadedTupleRest1,
): string {
  // Currently accepted (unsound: `spreadParam.isSome()` treats fixed tuple rest as unbounded).
  const g: (a: string, b: number) => string = f;
  return g("hi", 42);
}
export function testTupleRestSourceToLongerTupleRestTarget(
  f: OverloadedTupleRest1,
): string {
  // Currently accepted (unsound: 1-element tuple rest treated as unbounded).
  const g: (...args: readonly [string, number]) => string = f;
  return g("hi", 42);
}

// 2. Overloaded source with 1 plain param + 1-element tuple rest (effective
// max arity 2) assigned to a 3-arg target: unsound because overload 2 handles
// 3 args and returns number.
interface OverloadedMixedTupleRest {
  (a: string, ...rest: readonly [number]): string;
  (a: string, b: number, c: boolean): number;
}
export function testMixedTupleRestSourceToLongerTarget(
  f: OverloadedMixedTupleRest,
): string {
  // Currently accepted (unsound: fixed tuple rest treated as unbounded).
  const g: (a: string, b: number, c: boolean) => string = f;
  return g("hi", 1, true);
}

// 3. Overloaded source with plain 2-arg overload assigned to a target with a
// fixed-length 2-element tuple rest (effective max arity 2): sound and should
// be accepted.
interface OverloadedPlain {
  (a: string, b: number): string;
  (a: boolean): boolean;
}
export function testPlainSourceToFixedTupleRestTarget(
  f: OverloadedPlain,
): string {
  // Currently rejected (overly strict: `t.spreadParam.isNone()` rejects fixed tuple rest target).
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const g: (...args: readonly [string, number]) => string = f;
  return g("hi", 42);
}

// 4. Preservation: overloaded source whose 2-element tuple rest matches a
// 2-arg plain target stays accepted.
interface OverloadedTupleRest2 {
  (...args: readonly [string, number]): string;
  (a: boolean): boolean;
}
export function testSameArityTupleRestSourceToPlainTarget(
  f: OverloadedTupleRest2,
): string {
  const g: (a: string, b: number) => string = f;
  return g("hi", 42);
}

// 5. Preservation: single-signature source with fixed tuple rest assigned to a
// longer plain target stays accepted (no overload dispatch to mismatch).
export function testSingleTupleRestToLongerTarget(
  f: (...args: readonly [string]) => string,
): string {
  const g: (a: string, b: number) => string = f;
  return g("hi", 42);
}
