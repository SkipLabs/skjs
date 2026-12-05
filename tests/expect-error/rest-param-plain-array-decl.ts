// Soundness tests for rest parameter declarations whose type cannot be
// satisfied by a plain JavaScript `Array` at runtime (Array subclasses with
// extra members, interfaces/intersections with required extra properties,
// branded arrays, and generic constraints requiring such types).

class MyArray extends Array<string> {
  tag: number = 1;
}

interface CustomRO extends ReadonlyArray<string> {
  readonly tag: number;
}

type TaggedArray = readonly string[] & { readonly tag: number };
type TaggedTuple = readonly [string, number] & { readonly tag: number };

declare const brand: unique symbol;
type BrandedArr = readonly string[] & { readonly [brand]: true };

// Concrete Array subclass with extra field must be rejected.
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
function badSubclass(...args: MyArray): number {
  return args.tag;
}

// Concrete sub-interface with required extra field must be rejected.
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
function badInterface(...args: CustomRO): number {
  return args.tag;
}

// Concrete array intersection with required extra field must be rejected.
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
function badArrayInter(...args: TaggedArray): number {
  return args.tag;
}

// Concrete tuple intersection with required extra field must be rejected.
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
function badTupleInter(...args: TaggedTuple): number {
  return args.tag;
}

// Concrete branded array must be rejected.
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
function badBranded(...args: BrandedArr): BrandedArr {
  return args;
}

// Union where no branch can be satisfied by a plain Array must be rejected.
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
function badUnion(...args: MyArray | TaggedArray): number {
  return args.tag;
}

// Method and constructor with non-plain rest param must be rejected.
class BadClass {
  n: number;
  // @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
  constructor(...args: MyArray) {
    this.n = args.tag;
  }
  // @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
  m(...args: CustomRO): number {
    return args.tag;
  }
}

// Arrow callback passed to generic forwarder is rejected at its rest parameter.
function returnForward<T extends readonly string[]>(
  fn: (...args: T) => T,
  t: T,
): T {
  return fn(...t);
}
function exploitReturnForward(): number {
  const r: MyArray = returnForward<MyArray>(
    // @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
    (...args: MyArray): MyArray => args,
    new MyArray(),
  );
  return r.tag;
}

// Function type annotation with non-plain rest param must be rejected.
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
type BadFnType = (...args: CustomRO) => number;
function useBadFnType(f: BadFnType): BadFnType {
  return f;
}

// Generic rest parameter constrained by non-plain array must be rejected.
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
function badGenericSubclass<T extends MyArray>(...args: T): number {
  return args.tag;
}
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
function badGenericInterface<T extends CustomRO>(...args: T): number {
  return args.tag;
}
// @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
function badGenericInter<T extends TaggedArray>(...args: T): number {
  return args.tag;
}
function badTransitiveGeneric<A extends CustomRO, B extends A>(
  // @skjs-expect-error A rest parameter type must be satisfiable by a plain Array at runtime
  ...args: B
): number {
  return args.tag;
}

// Valid declarations — must continue to pass.
function okOptionalExtra(
  ..._args: string[] & { readonly tag?: number }
): void {}
function okUnionWithPlain(..._args: MyArray | readonly string[]): void {}
function okTupleUnion(..._args: [string] | [number, boolean]): void {}
function okNever(..._args: never): void {}

void badSubclass;
void badInterface;
void badArrayInter;
void badTupleInter;
void badBranded;
void badUnion;
void BadClass;
void exploitReturnForward;
void useBadFnType;
void badGenericSubclass;
void badGenericInterface;
void badGenericInter;
void badTransitiveGeneric;
void okOptionalExtra;
void okUnionWithPlain;
void okTupleUnion;
void okNever;
