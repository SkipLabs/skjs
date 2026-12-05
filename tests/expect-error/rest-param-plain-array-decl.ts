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

// PINNED SOUNDNESS HOLE: concrete Array subclass with extra field.
function badSubclass(...args: MyArray): number {
  return args.tag;
}

// PINNED SOUNDNESS HOLE: concrete sub-interface with required extra field.
function badInterface(...args: CustomRO): number {
  return args.tag;
}

// PINNED SOUNDNESS HOLE: concrete array intersection with required extra field.
function badArrayInter(...args: TaggedArray): number {
  return args.tag;
}

// PINNED SOUNDNESS HOLE: concrete tuple intersection with required extra field.
function badTupleInter(...args: TaggedTuple): number {
  return args.tag;
}

// PINNED SOUNDNESS HOLE: concrete branded array.
function badBranded(...args: BrandedArr): BrandedArr {
  return args;
}

// PINNED SOUNDNESS HOLE: union where no branch can be satisfied by a plain Array.
function badUnion(...args: MyArray | TaggedArray): number {
  return args.tag;
}

// PINNED SOUNDNESS HOLE: method and constructor with non-plain rest param.
class BadClass {
  n: number;
  constructor(...args: MyArray) {
    this.n = args.tag;
  }
  m(...args: CustomRO): number {
    return args.tag;
  }
}

// PINNED SOUNDNESS HOLE: arrow callback passed to generic forwarder exploits
// the concrete non-plain rest parameter even with rigid `T` forwarding.
function returnForward<T extends readonly string[]>(
  fn: (...args: T) => T,
  t: T,
): T {
  return fn(...t);
}
function exploitReturnForward(): number {
  const r: MyArray = returnForward<MyArray>(
    (...args: MyArray): MyArray => args,
    new MyArray(),
  );
  return r.tag;
}

// PINNED SOUNDNESS HOLE: function type annotation with non-plain rest param.
type BadFnType = (...args: CustomRO) => number;
function useBadFnType(f: BadFnType): BadFnType {
  return f;
}

// PINNED SOUNDNESS HOLE: generic rest parameter constrained by non-plain array.
function badGenericSubclass<T extends MyArray>(...args: T): number {
  return args.tag;
}
function badGenericInterface<T extends CustomRO>(...args: T): number {
  return args.tag;
}
function badGenericInter<T extends TaggedArray>(...args: T): number {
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
void okOptionalExtra;
void okUnionWithPlain;
void okTupleUnion;
void okNever;
