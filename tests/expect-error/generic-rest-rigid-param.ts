// Soundness tests for calling functions whose rest parameter type is a rigid
// (abstract) generic type parameter `T`.
//
// Inside a generic function `<T extends readonly string[]>`, a call like
// `makeRest<T>("a", "b")` or `makeRest<T>(...plainArr)` does NOT guarantee
// that the runtime rest array has type `T` (since `T` can be instantiated
// with a narrower literal tuple like `readonly ["only"]` or fixed-length
// `readonly [string]`). Only forwarding a single spread `...t` whose type is
// assignable to `T` (with no extra rest arguments) preserves `T`.

function makeRest<T extends readonly string[]>(...args: T): T {
  return args;
}

function makeTupleRest<T extends readonly [string, number]>(...args: T): T {
  return args;
}

// PINNED SOUNDNESS HOLE: passing literal args to a rigid generic rest param
// forges any subtype of `readonly string[]` (e.g. `readonly ["only"]`).
function evilRigid<T extends readonly string[]>(): T {
  return makeRest<T>("a", "b");
}

function exploitEvilRigidLiteral(): "only" {
  const r: readonly ["only"] = evilRigid<readonly ["only"]>();
  return r[0];
}

// PINNED SOUNDNESS HOLE: passing zero args to a rigid generic rest param
// forges non-empty tuple types like `readonly [string]`.
function evilEmpty<T extends readonly string[]>(): T {
  return makeRest<T>();
}

// PINNED SOUNDNESS HOLE: spreading a plain `readonly string[]` into a rigid
// `T` rest param forges narrower tuple/literal types.
function evilSpreadPlain<T extends readonly string[]>(
  arr: readonly string[],
): T {
  return makeRest<T>(...arr);
}

// PINNED SOUNDNESS HOLE: prepending an extra rest arg before `...t` breaks
// tuple length and element positions of `T`.
function evilExtraPlusSpread<T extends readonly string[]>(t: T): T {
  return makeRest<T>("a", ...t);
}

// PINNED SOUNDNESS HOLE: passing widened tuple args `("a", 1)` to a rigid
// tuple rest param `T extends readonly [string, number]` forges literal
// tuples like `readonly ["only", 42]`.
function evilRigidTuple<T extends readonly [string, number]>(): T {
  return makeTupleRest<T>("a", 1);
}

function exploitRigidTuple(): "only" {
  const r: readonly ["only", 42] = evilRigidTuple<readonly ["only", 42]>();
  return r[0];
}

// Valid forwarding cases — must continue to pass.
function validForward<T extends readonly string[]>(
  fn: (...args: T) => void,
  t: T,
): void {
  fn(...t);
}

function validForwardWithFixed<T extends readonly string[]>(
  fn: (x: number, ...args: T) => void,
  t: T,
): void {
  fn(1, ...t);
}

function validForwardTuple<T extends readonly [string, number]>(
  fn: (...args: T) => void,
  t: T,
): void {
  fn(...t);
}

void exploitEvilRigidLiteral;
void exploitRigidTuple;
void validForward;
void validForwardWithFixed;
void validForwardTuple;
