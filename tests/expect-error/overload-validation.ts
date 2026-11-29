// Pinning tests for overload validation and subtyping before fixes land.

// 1. Overloaded source -> rest-param target: a non-rest overload must NOT
// satisfy a target whose rest parameter accepts arbitrary argument counts
// (dispatching at runtime to a longer overload can return a different type).
declare function ovArity(x: string): string;
declare function ovArity(x: string, y: number): number;
export function testOverloadToRestTarget(): string {
  // Currently accepted (bug: `covers` ignores `t.spreadParam.isSome()`).
  const f: (x: string, ...rest: number[]) => string = ovArity;
  return f("a", 42);
}
// Single-signature source -> rest-param target stays accepted (no overload
// dispatch to mismatch).
export function testSingleToRestTarget(): string {
  const one = (x: string): string => x;
  const f: (x: string, ...rest: number[]) => string = one;
  return f("a", 42);
}

// 2. Constructor implementation not last in an overload group must error (TS2390).
class CtorImplNotLast {
  constructor(x: string) {}
  // Currently silent because constructor() received allowMissing=true whenever
  // any constructor body existed, and checkMethodOverloadGroups didn't check
  // that the implementation comes last.
  constructor(x: string);
}

// 3. Construct signatures with explicit `this` parameter (should be TS2681).
// Currently accepted at declaration time; errors only at `new` with a `this`
// context mismatch instead of TS2681 at the `this` parameter.
type NewFnWithThis = new (this: { a: number }, x: string) => { a: number };
type NewObjWithThis = {
  new (this: { a: number }, x: string): { a: number };
};
interface NewIfaceWithThis {
  new (this: { a: number }, x: string): { a: number };
}

function useNewWithThis(
  c1: NewFnWithThis,
  c2: NewObjWithThis,
  c3: NewIfaceWithThis,
): void {
  // @skjs-expect-error The 'this' context is not assignable to method's 'this' type
  const r1: { a: number } = new c1("hi");
  // @skjs-expect-error The 'this' context is not assignable to method's 'this' type
  const r2: { a: number } = new c2("hi");
  // @skjs-expect-error The 'this' context is not assignable to method's 'this' type
  const r3: { a: number } = new c3("hi");
}

// 4. Interleaved overload contiguity (should be TS2391 / TS2390).
// Currently silently accepted when another declaration sits between an
// overload signature and its implementation.
function interleavedFn(x: string): string;
const sepFn = 1;
function interleavedFn(x: string): string {
  return x;
}

function interleavedTwoSigs(x: string): string;
function interleavedTwoSigs(x: number): number;
const sepFn2 = 1;
function interleavedTwoSigs(x: string | number): string | number {
  return x;
}

// Ambient declarations separated by another declaration are legal in tsc.
declare function ambientSeparated(x: string): string;
const sepAmbient = 1;
declare function ambientSeparated(x: number): number;

class InterleavedMethod {
  m(x: string): string;
  x: number = 1;
  m(x: string): string {
    return x;
  }
}

class InterleavedCtor {
  constructor(x: string);
  x: number = 1;
  constructor(x: string) {}
}

// Interface methods separated by a field are legal in tsc.
interface InterfaceSeparated {
  m(x: string): string;
  x: number;
  m(x: number): number;
}
