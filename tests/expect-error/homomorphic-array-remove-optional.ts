///////////////////////////////////////////////////////////////////////////////
// Tests for `-?` on homomorphic array mapped types:
//   1. Unconstrained abstract element type `E` in `MyRequired<E[]>` is rejected
//      outside generic type-definition validation (closing the soundness hole
//      where `tsc --strict` lets `undefined` be pushed/returned into `number[]`).
//   2. Alias-only expansion preserves `TSInst` identity for tuples/arrays/
//      classes across `-?`, so `Mutable<Step1[number]>` on
//      `Step1 = MyRequired<(readonly [number, string] | undefined)[]>` stays
//      `[number, string]`.
///////////////////////////////////////////////////////////////////////////////

type MyRequired<T> = { [P in keyof T]-?: T[P] };
type Mutable<T> = { -readonly [P in keyof T]: T[P] };

// 1a. Unconstrained `E` in `MyRequired<E[]>` is rejected instead of allowing
//     `undefined` to be pushed into `number[]` at concrete instantiations.
function pushUnconstrained<E>(
  x: E,
  // @skjs-expect-error Removing 'undefined' via '-?' on an array with an unconstrained abstract element type is not yet supported by SKJS; constrain the type parameter or use a concrete element type
  xs: MyRequired<E[]>,
): void {
  xs.push(x);
}

function callPushUnconstrained(): void {
  const nums: number[] = [1, 2];
  pushUnconstrained<number | undefined>(undefined, nums);
}

// 1b. Unconstrained `E` in return type `MyRequired<E[]>` is also rejected.
function makeUnconstrained<E>(
  x: E,
  // @skjs-expect-error Removing 'undefined' via '-?' on an array with an unconstrained abstract element type is not yet supported by SKJS; constrain the type parameter or use a concrete element type
): MyRequired<E[]> {
  return [x];
}

function callMakeUnconstrained(): number[] {
  return makeUnconstrained<number | undefined>(undefined);
}

// 2. Valid constrained element types remain accepted and sound.
function pushConstrainedNoUndef<E extends number>(
  x: E,
  xs: MyRequired<E[]>,
): void {
  xs.push(x);
}

function readConstrainedWithUndef<E extends number | undefined>(
  xs: MyRequired<E[]>,
): number | undefined {
  return xs[0];
}

function rejectPushConstrainedWithUndef<E extends number | undefined>(
  x: E,
  xs: MyRequired<E[]>,
): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  xs.push(x);
}

// 3. Generic alias wrapping `MyRequired<E[]>` defers during type-definition
//    validation and specializes cleanly on concrete instantiations.
type ReqArr<E> = MyRequired<E[]>;

function concreteReqArr(): ReqArr<number | undefined> {
  return [1, 2];
}

function concreteReqArrRejectsUndefined(): ReqArr<number | undefined> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return [undefined];
}

// 4. Concrete `unknown[]` stays `unknown[]` (matching tsc, no type param).
function unknownReqArr(): MyRequired<unknown[]> {
  return [1, undefined, "a"];
}

// 5. Tuple `TSInst` preservation across `-?` on `(readonly [number, string] | undefined)[]`:
//    `Mutable<Step1[number]>` preserves `[number, string]`.
type Step1 = MyRequired<(readonly [number, string] | undefined)[]>;
type Step2 = Mutable<Step1[number]>;

function tuplePreservedAcrossRequired(x: Step2): [number, string] {
  return x;
}

// 6. Type alias to `(readonly [number, string] | undefined)` expands the alias
//    and strips `undefined` while preserving tuple `TSInst` identity.
type MaybePair = readonly [number, string] | undefined;
type AliasStep1 = MyRequired<MaybePair[]>;
type AliasStep2 = Mutable<AliasStep1[number]>;

function aliasedTuplePreserved(x: AliasStep2): [number, string] {
  return x;
}

// 7. `Awaited` inside `MyRequired<...[]>` still unwraps thenables and strips `undefined`.
type AwaitedNumArr = MyRequired<Awaited<Promise<number | undefined>>[]>;

function awaitedNumArrWorks(): AwaitedNumArr {
  return [1, 2];
}

function awaitedNumArrRejectsUndefined(): AwaitedNumArr {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return [undefined];
}
