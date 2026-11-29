// Tests that rest parameters are implicitly readonly.
// ...x: T[] is treated as ...x: readonly T[] (ReadonlyArray<T>).

///////////////////////////////////////////////////////////////////////////////
// Rest param is ReadonlyArray, not Array
///////////////////////////////////////////////////////////////////////////////

function acceptsRO(...nums: number[]): ReadonlyArray<number> {
  return nums;
}

function rejectsArray(...nums: number[]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<number> = nums;
}

///////////////////////////////////////////////////////////////////////////////
// Element read works, mutation does not
///////////////////////////////////////////////////////////////////////////////

function readElement(...items: string[]): string | undefined {
  return items[0];
}

function noMutation(...items: string[]): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  items.push("x");
}

///////////////////////////////////////////////////////////////////////////////
// Explicit readonly T[] annotation still works
///////////////////////////////////////////////////////////////////////////////

function explicitReadonly(...x: readonly number[]): ReadonlyArray<number> {
  return x;
}

///////////////////////////////////////////////////////////////////////////////
// Function type annotations: rest params in function types are also readonly
///////////////////////////////////////////////////////////////////////////////

type RestFn = (...args: number[]) => void;

function takesRestFn(f: RestFn): void {
  f(1, 2, 3);
}

///////////////////////////////////////////////////////////////////////////////
// Subtyping: function with rest is assignable to compatible type
///////////////////////////////////////////////////////////////////////////////

function implRest(_a: number, ..._rest: string[]): void {}
function testSubtyping(): void {
  const f: (a: number, ...rest: string[]) => void = implRest;
}

///////////////////////////////////////////////////////////////////////////////
// Tuple rest params
// Tuples are already non-assignable to mutable Array, but index mutation
// is not yet rejected (requires readonly tuple support).
///////////////////////////////////////////////////////////////////////////////

// FIXME: tuple rest should reject index mutation, but readonly tuples aren't supported yet
function tupleMutation(...args: [string, number]): void {
  args[0] = "x";
}

// Tuple rest is already not assignable to mutable Array
function tupleToArray(...args: [string, number]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<string | number> = args;
}

///////////////////////////////////////////////////////////////////////////////
// Generic rest type variable is readonly inside the body
///////////////////////////////////////////////////////////////////////////////

function genericRestMutation<T extends ReadonlyArray<number>>(
  ...args: T
): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<number> = args;
}

///////////////////////////////////////////////////////////////////////////////
// Type alias: rest param with type alias for array is also readonly
///////////////////////////////////////////////////////////////////////////////

type Numbers = number[];

// FIXME: type alias rest should also be treated as readonly, but
// arrayToReadonlyArray only matches literal Array<T>, not aliases.
// Compare with acceptsRO/rejectsArray above which use `number[]` directly.

// This works because nums stays as Array<number> (not converted to readonly),
// and Array<number> is assignable to ReadonlyArray<number>.
function aliasRest(...nums: Numbers): ReadonlyArray<number> {
  // FIXME: This mutation should be rejected but isn't,
  // because nums is still mutable Array<number>.
  nums.push(42);
  return nums;
}

// FIXME: This should error (like rejectsArray above) but doesn't,
// because the type alias prevents the Array→ReadonlyArray conversion.
function aliasRestRejectsArray(...nums: Numbers): void {
  const arr: Array<number> = nums;
}

// Non-alias version correctly rejects the same assignment.
function nonAliasRestRejectsArray(...nums: number[]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<number> = nums;
}

///////////////////////////////////////////////////////////////////////////////
// Shared type parameter: T used for both rest param and mutable sink.
// Without readonly rest, the sink could mutate the rest array unsoundly.
///////////////////////////////////////////////////////////////////////////////

function passThroughToSink<T>(
  sink: (items: Array<T>) => void,
  ...items: T[]
): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  sink(items);
}

function passThroughToSinkRO<T>(
  sink: (items: ReadonlyArray<T>) => void,
  ...items: T[]
): void {
  sink(items);
}

function assignRestToMutable<T>(target: Array<T>, ...source: T[]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const copy: Array<T> = source;
}

function assignRestToReadonly<T>(
  target: ReadonlyArray<T>,
  ...source: T[]
): void {
  const copy: ReadonlyArray<T> = source;
}

///////////////////////////////////////////////////////////////////////////////
// Full-array type parameter with mutable constraint:
// <T extends SomeType[]>(...rest: T) is rejected because mutable Array
// constraints are unsound for rest parameters.
///////////////////////////////////////////////////////////////////////////////

// @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
function fullMutableConstraint<T extends string[]>(...args: T): void {
  // If this were allowed, T = string[] means args is mutable,
  // and a mutator could .push() on the rest array.
  const mutRef: T = args;
}

function fullMutableWithSink<T extends string[]>(
  mutator: (arr: T) => void,
  // @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
  ...args: T
): void {
  // If this were allowed, mutator could mutate the rest array.
  mutator(args);
}

// @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
function fullMutableReturn<T extends number[]>(...args: T): T {
  // If this were allowed, caller gets a mutable handle to the rest array.
  return args;
}

///////////////////////////////////////////////////////////////////////////////
// Full-array type parameter with readonly constraint:
// <T extends readonly SomeType[]>(...rest: T) is allowed, but args has type T
// which could still be a mutable subtype — needs Readonly<T>.
///////////////////////////////////////////////////////////////////////////////

// FIXME: args has type T which could be a mutable array type.
// Ideally args should be Readonly<T>, but Readonly<> isn't supported yet.
function fullReadonlyConstraint<T extends readonly string[]>(...args: T): void {
  // T could be string[] (mutable subtype of readonly string[]).
  // Currently args has type T, so this passes even though it shouldn't.
  const mutRef: T = args;
}

// FIXME: same soundness hole with a sink
function fullReadonlyWithSink<T extends readonly string[]>(
  mutator: (arr: T) => void,
  ...args: T
): void {
  // This passes because args: T and mutator expects T.
  // If T = string[], mutator could call .push() on the rest array.
  mutator(args);
}

///////////////////////////////////////////////////////////////////////////////
// Additional tuple, alias, union, intersection, arrow, method, and constructor
// rest-parameter cases (pinned before the fix)
///////////////////////////////////////////////////////////////////////////////

type Pair = [string, number];
type NestedNumbers = Numbers;
type NestedPair = Pair;
type GenericItems<T> = T[];
type GenericPair<A, B> = [A, B];
type ArrayOrTuple = number[] | [string, number];
type TupleUnion = [string, number] | [boolean];
type TaggedNumbers = number[] & { readonly tag?: string };
type TaggedPair = [string, number] & { readonly tag?: string };

// Tuple rest: reads and readonly tuple assignment work; mutation & mutable
// tuple escape are unsound (pinned as accepted before fix).
function tupleRestRead(...args: [string, number]): readonly [string, number] {
  const _s: string = args[0];
  const _n: number = args[1];
  return args;
}

// FIXME: mutable tuple escape should be rejected
function tupleRestRejectsMutableTuple(...args: [string, number]): void {
  const mut: [string, number] = args;
}

// Tuple alias rest
// FIXME: tuple alias rest should reject index mutation and mutable tuple escape
function tupleAliasMutation(...args: Pair): void {
  args[0] = "y";
}

function tupleAliasEscape(...args: Pair): void {
  const mut: [string, number] = args;
}

function tupleAliasRead(...args: Pair): readonly [string, number] {
  return args;
}

// Nested alias rest (alias to alias)
// FIXME: nested array alias rest should reject mutation and Array assignment
function nestedAliasMutation(...nums: NestedNumbers): void {
  nums.push(1);
}

function nestedAliasEscape(...nums: NestedNumbers): void {
  const arr: number[] = nums;
}

// FIXME: nested tuple alias rest should reject index mutation
function nestedTupleAliasMutation(...pair: NestedPair): void {
  pair[1] = 99;
}

// Generic type aliases
// FIXME: generic array alias rest should reject mutation and Array assignment
function genericAliasRest<T>(...items: GenericItems<T>): void {
  const arr: Array<T> = items;
}

// FIXME: generic tuple alias rest should reject mutable tuple escape
function genericTupleAliasRest<A, B>(...pair: GenericPair<A, B>): void {
  const mut: [A, B] = pair;
}

// Union rest params containing mutable arrays / tuples
// FIXME: union of mutable array and tuple should be readonly
function unionArrayOrTupleMutation(...args: ArrayOrTuple): void {
  const mut: number[] | [string, number] = args;
}

// FIXME: union of mutable tuples should reject index mutation
function unionTupleMutation(...args: TupleUnion): void {
  const mut: [string, number] | [boolean] = args;
}

// Intersection rest params containing mutable arrays / tuples
// FIXME: intersection with mutable array should reject push
function interArrayMutation(...args: TaggedNumbers): void {
  args.push(1);
}

// FIXME: intersection with mutable tuple should reject index mutation
function interTupleMutation(...args: TaggedPair): void {
  args[0] = "z";
}

// Arrow functions
function testArrowRestParams(): void {
  // FIXME: arrow function tuple rest should reject index mutation
  const arrowTupleMutation = (...args: [string, number]): void => {
    args[0] = "x";
  };

  // FIXME: arrow function alias rest should reject push
  const arrowAliasMutation = (...nums: Numbers): void => {
    nums.push(1);
  };

  arrowTupleMutation("a", 1);
  arrowAliasMutation(1, 2);
}

// Generic rest parameter with mutable tuple or nested alias constraint
// FIXME: mutable tuple constraint on generic rest param should be rejected
function genericMutableTupleConstraint<T extends [string, number]>(
  ...args: T
): void {
  args[0] = "x";
}

// FIXME: nested mutable alias constraint on generic rest param should be rejected
function genericNestedAliasConstraint<T extends NestedNumbers>(
  ...args: T
): void {
  args.push(1);
}

// Class methods and constructors
class RestParamClass {
  // FIXME: constructor tuple rest should reject index mutation
  constructor(...args: [string, number]) {
    args[0] = "x";
  }

  // FIXME: method tuple rest should reject index mutation
  methodTuple(...args: [string, number]): void {
    args[1] = 2;
  }

  // FIXME: method alias rest should reject push
  methodAlias(...nums: Numbers): void {
    nums.push(1);
  }
}

// Callers and function-type subtyping with tuple & alias rest params
function testTupleAndAliasCallers(): void {
  const _r1 = tupleRestRead("a", 1);
  const tup: [string, number] = ["a", 1];
  const roTup: readonly [string, number] = ["a", 1];
  const _r2 = tupleRestRead(...tup);
  const _r3 = tupleRestRead(...roTup);
  const _r4 = tupleAliasRead("a", 1);
  const _r5 = tupleAliasRead(...tup);
  const _r6 = tupleAliasRead(...roTup);

  const arr: number[] = [1, 2];
  const roArr: readonly number[] = [1, 2];
  const _r7 = aliasRest(1, 2);
  const _r8 = aliasRest(...arr);
  const _r9 = aliasRest(...roArr);

  const _fn1: (...args: [string, number]) => readonly [string, number] =
    tupleRestRead;
  const _fn2: (a: string, b: number) => readonly [string, number] =
    tupleRestRead;
  const _fn3: (...args: Pair) => void = (_a: string, _b: number): void => {};
  const _fn4: (
    ...args: readonly [string, number]
  ) => readonly [string, number] = tupleRestRead;
  const _fn5: (...args: [string, number]) => void = (
    ..._args: readonly [string, number]
  ): void => {};
  const _fn6: (...nums: Numbers) => void = (
    ..._nums: readonly number[]
  ): void => {};
  const _fn7: (...args: [string, number]) => void = (
    ..._args: [string, number]
  ): void => {};

  const c = new RestParamClass("a", 1);
  c.methodTuple("a", 1);
  c.methodAlias(1, 2);
}
