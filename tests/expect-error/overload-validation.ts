// Tests for overload validation, subtyping, and contiguity.

// 1. Overloaded source -> rest-param target: a non-rest overload must NOT
// satisfy a target whose rest parameter accepts arbitrary argument counts
// (dispatching at runtime to a longer overload can return a different type).
declare function ovArity(x: string): string;
declare function ovArity(x: string, y: number): number;
export function testOverloadToRestTarget(): string {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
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
  // @skjs-expect-error Constructor implementation is missing
  constructor(x: string);
}

// 3. Construct signatures with explicit `this` parameter (TS2681).
// @ts-expect-error A constructor cannot have a 'this' parameter
type NewFnWithThis = new (this: { a: number }, x: string) => { a: number };
type NewObjWithThis = {
  // @ts-expect-error A constructor cannot have a 'this' parameter
  new (this: { a: number }, x: string): { a: number };
};
interface NewIfaceWithThis {
  // @ts-expect-error A constructor cannot have a 'this' parameter
  new (this: { a: number }, x: string): { a: number };
}

function useNewWithThis(
  c1: NewFnWithThis,
  c2: NewObjWithThis,
  c3: NewIfaceWithThis,
): void {
  // No cascading `this` mismatch at construction sites once `this` is dropped.
  const r1: { a: number } = new c1("hi");
  const r2: { a: number } = new c2("hi");
  const r3: { a: number } = new c3("hi");
}

// 4. Interleaved overload contiguity (TS2391 / TS2390).
// Interleaving another declaration between an overload signature and its
// implementation is rejected (TS2391 for functions/methods, TS2390 for ctors).
// @ts-expect-error Function implementation is missing or not immediately following the declaration
function interleavedFn(x: string): string;
const sepFn = 1;
function interleavedFn(x: string): string {
  return x;
}

function interleavedTwoSigs(x: string): string;
// @ts-expect-error Function implementation is missing or not immediately following the declaration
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
  // @ts-expect-error Function implementation is missing or not immediately following the declaration
  m(x: string): string;
  x: number = 1;
  m(x: string): string {
    return x;
  }
}

class InterleavedCtor {
  // @ts-expect-error Constructor implementation is missing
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
