// Tests for rest-parameter mutability inside function bodies, readonly
// signatures, and generic bare-TVar rest constraints.
//
// In JavaScript, `...rest` always allocates a fresh Array at call time (never
// aliasing a caller's array/tuple), so concrete rest parameters keep their
// annotated mutability inside the function body (mutable unless explicitly
// annotated `readonly`), while external function signatures treat rest
// parameters covariantly/readonly and generic `<T extends ...>(...args: T)`
// constraints must still be readonly.

///////////////////////////////////////////////////////////////////////////////
// Concrete array rest param is mutable Array inside the body unless readonly
///////////////////////////////////////////////////////////////////////////////

function acceptsRO(...nums: number[]): ReadonlyArray<number> {
  return nums;
}

function acceptsArray(...nums: number[]): void {
  const arr: Array<number> = nums;
}

///////////////////////////////////////////////////////////////////////////////
// Element read and mutation work on mutable rest params
///////////////////////////////////////////////////////////////////////////////

function readElement(...items: string[]): string | undefined {
  return items[0];
}

function allowsMutation(...items: string[]): void {
  // @skjs-expect-warning Mutating rest parameter 'items' is discouraged; copy it first (e.g. '[...items]') or mark it 'readonly'
  items.push("x");
}

///////////////////////////////////////////////////////////////////////////////
// Explicit readonly T[] annotation still works
///////////////////////////////////////////////////////////////////////////////

function explicitReadonly(...x: readonly number[]): ReadonlyArray<number> {
  return x;
}

///////////////////////////////////////////////////////////////////////////////
// Function type annotations: rest params in function types stay covariant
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
// Mutable tuple rest params allow index mutation inside the body (fresh array
// at call time), while remaining non-assignable to mutable Array<U>.
///////////////////////////////////////////////////////////////////////////////

function tupleMutation(...args: [string, number]): void {
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args[0] = "x";
}

// Tuple rest is still not assignable to mutable Array
function tupleToArray(...args: [string, number]): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<string | number> = args;
}

///////////////////////////////////////////////////////////////////////////////
// Generic rest type variable with ReadonlyArray constraint stays readonly
///////////////////////////////////////////////////////////////////////////////

function genericRestMutation<T extends ReadonlyArray<number>>(
  ...args: T
): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const arr: Array<number> = args;
}

///////////////////////////////////////////////////////////////////////////////
// Type alias: rest param with mutable alias keeps its annotated mutability
///////////////////////////////////////////////////////////////////////////////

type Numbers = number[];

function aliasRest(...nums: Numbers): ReadonlyArray<number> {
  // @skjs-expect-warning Mutating rest parameter 'nums' is discouraged; copy it first (e.g. '[...nums]') or mark it 'readonly'
  nums.push(42);
  return nums;
}

function aliasRestAcceptsArray(...nums: Numbers): void {
  const arr: Array<number> = nums;
}

function nonAliasRestAcceptsArray(...nums: number[]): void {
  const arr: Array<number> = nums;
}

///////////////////////////////////////////////////////////////////////////////
// Shared type parameter: concrete `...items: T[]` allocates a fresh T[] per
// call, so passing it to a mutable sink or assigning to Array<T> is sound.
///////////////////////////////////////////////////////////////////////////////

function passThroughToSink<T>(
  sink: (items: Array<T>) => void,
  ...items: T[]
): void {
  sink(items);
}

function passThroughToSinkRO<T>(
  sink: (items: ReadonlyArray<T>) => void,
  ...items: T[]
): void {
  sink(items);
}

function assignRestToMutable<T>(target: Array<T>, ...source: T[]): void {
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
// <T extends SomeType[]>(...rest: T) is rejected because variadic call-site
// inference infers `readonly` tuples and mutable Array constraints break
// tuple arity invariants if satisfied by tuples.
///////////////////////////////////////////////////////////////////////////////

// @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
function fullMutableConstraint<T extends string[]>(...args: T): void {
  const mutRef: T = args;
}

function fullMutableWithSink<T extends string[]>(
  mutator: (arr: T) => void,
  // @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
  ...args: T
): void {
  mutator(args);
}

// @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
function fullMutableReturn<T extends number[]>(...args: T): T {
  return args;
}

///////////////////////////////////////////////////////////////////////////////
// Full-array type parameter with readonly constraint:
// <T extends readonly SomeType[]>(...rest: T) is allowed.
///////////////////////////////////////////////////////////////////////////////

function fullReadonlyConstraint<T extends readonly string[]>(...args: T): void {
  const ref: T = args;
}

function fullReadonlyWithSink<T extends readonly string[]>(
  sink: (arr: T) => void,
  ...args: T
): void {
  sink(args);
}

///////////////////////////////////////////////////////////////////////////////
// Explicit readonly, arrows/methods/constructors, caller spreads, function
// subtyping, and generic mutable constraints
///////////////////////////////////////////////////////////////////////////////

type RONumbers = readonly number[];
type ROPair = readonly [string, number];
type Pair = [string, number];
type NestedNumbers = Numbers;
type ArrayOrTuple = number[] | [string, number];

// Explicit readonly rest params must always reject mutation
function explicitReadonlyArrayMutation(...nums: readonly number[]): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  nums.push(1);
}

function explicitReadonlyTupleMutation(
  ...args: readonly [string, number]
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  args[0] = "x";
}

function explicitReadonlyAliasMutation(...nums: RONumbers): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  nums.push(1);
}

function explicitReadonlyTupleAliasMutation(...args: ROPair): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  args[0] = "x";
}

// Arrow function, class method, and constructor with mutable rest params
function testArrowRestMutate(): void {
  const arrowRestMutate = (...nums: number[]): Array<number> => {
    // @skjs-expect-warning Mutating rest parameter 'nums' is discouraged; copy it first (e.g. '[...nums]') or mark it 'readonly'
    nums.push(1);
    return nums;
  };
}

function testArrowReadonlyRest(): void {
  const arrowReadonlyRest = (...nums: readonly number[]): void => {
    // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
    nums.push(1);
  };
}

class RestCtorContainer {
  constructor(...nums: number[]) {
    // @skjs-expect-warning Mutating rest parameter 'nums' is discouraged; copy it first (e.g. '[...nums]') or mark it 'readonly'
    nums.push(1);
  }
}

class RestMethodContainer {
  mutateRest(...nums: number[]): Array<number> {
    // @skjs-expect-warning Mutating rest parameter 'nums' is discouraged; copy it first (e.g. '[...nums]') or mark it 'readonly'
    nums.push(1);
    return nums;
  }
}

class RestReadonlyMethodContainer {
  readonlyRest(...nums: readonly number[]): void {
    // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
    nums.push(1);
  }
}

// Caller spreads with readonly arrays/tuples and contravariant subtyping
function takeMutableNums(...nums: number[]): void {}
function takeReadonlyNums(...nums: readonly number[]): void {}
function takeMutablePair(...args: Pair): void {}
function takeWideNums(...nums: (string | number)[]): void {}
function takeWidePair(...args: [string | number, boolean]): void {}

function testCallersAndSubtyping(
  roNums: readonly number[],
  roPair: readonly [string, number],
): void {
  takeMutableNums(...roNums);
  takeMutablePair(...roPair);

  const f1: (...args: readonly number[]) => void = takeMutableNums;
  const f2: (...args: number[]) => void = takeReadonlyNums;
  const f3: (...args: string[]) => void = takeWideNums;
  const f4: (a: string, b: true) => void = takeWidePair;
  const f5: (...args: readonly [string, true]) => void = takeWidePair;
  const f6: (...args: readonly number[]) => void = (
    ...nums: number[]
  ): void => {};
  const f7: (...args: string[]) => void = (
    ...nums: (string | number)[]
  ): void => {};
}

// Generic bare-TVar rest parameter with mutable tuple, nested alias, or union
// constraint: rejected by checkRestParamReadonly.
function genericMutableTupleConstraint<T extends [string, number]>(
  // @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
  ...args: T
): void {}

function genericNestedAliasConstraint<T extends NestedNumbers>(
  // @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
  ...args: T
): void {}

function genericUnionMutableConstraint<T extends ArrayOrTuple>(
  // @skjs-expect-error A rest parameter's constraint must use ReadonlyArray (or 'readonly T[]'), since rest parameters are readonly
  ...args: T
): void {}
