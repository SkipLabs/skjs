///////////////////////////////////////////////////////////////////////////////
// Pinning tests for `exactHomomorphicValue` / `exactHomomorphicKey` leaks in
// homomorphic mapped types with `as` clauses:
//   1. Mapped-`as` sets `exactHomomorphicValue => isHomomorphic` without
//      setting `exactHomomorphicKey`, so literal-key lookups (`TOpt["a"]`)
//      unsoundly drop `| undefined`.
//   2. Mapped-`as` does not gate on `srcOpt || outOpt`, so required source
//      keys indexing an unrelated optional object (`TOptStr[K]`) drop
//      `| undefined`.
//   3. Compound constructors clear `exactHomomorphicValue` without clearing
//      `exactHomomorphicKey`, so a nested mapped-`as` inside an outer
//      homomorphic mapped type inherits the outer `exactHomomorphicKey` (`K`)
//      and fails to match its own key `Q`, losing exact optionality on
//      `Inner[Q]`.
///////////////////////////////////////////////////////////////////////////////

type TOpt = { a?: number; b: string };
type TReq = { a: number };
type TOptStr = { a?: string };
type WithIdx = { [k: string]: number; a?: number };

// 1. Literal-key lookup inside a homomorphic mapped-`as` type must keep
//    `| undefined` (matching `tsc --strict --exactOptionalPropertyTypes`).
//    Currently fails because `as` path does not bind `exactHomomorphicKey`.
type AsLiteralKey = { [K in keyof TOpt as K]: TOpt["a"] };

export function testAsLiteralKeyRequired(): AsLiteralKey {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { b: undefined };
}

export function testAsLiteralKeyOptional(): AsLiteralKey {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined, b: 1 };
}

// 2. Required source key indexing an unrelated optional object in mapped-`as`
//    must keep `| undefined` (both bare and `-?`), unless `+?` makes the output
//    property optional.
type AsReqOther = { [K in keyof TReq as K]: TOptStr[K] };
type AsReqOtherMinus = { [K in keyof TReq as K]-?: TOptStr[K] };
type AsReqOtherPlus = { [K in keyof TReq as K]+?: TOptStr[K] };

export function testAsReqOther(): AsReqOther {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined };
}

export function testAsReqOtherMinus(): AsReqOtherMinus {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined };
}

export function testAsReqOtherPlus(): AsReqOtherPlus {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined };
}

// 3. Nested mapped-`as` inside an outer homomorphic mapped type must use its
//    own key `Q` rather than inheriting the outer `exactHomomorphicKey` (`K`).
//    Currently unsoundly accepts `{ x: { a: undefined } }` because `Q != K`.
type NestedMappedAs = {
  [K in keyof { x?: number }]: {
    [Q in keyof { a?: string } as Q]: { a?: string }[Q];
  };
};

export function testNestedMappedAs(): NestedMappedAs {
  return { x: { a: undefined } };
}

// 4. Genuine homomorphic mapped-`as` cases keep exact optionality (regression).
type AsKeepExact = { [K in keyof TOpt as K]: TOpt[K] };
type AsReqExact = { [K in keyof TOpt as K]-?: TOpt[K] };
type AsWithIdx = { [K in keyof WithIdx as K]: WithIdx[K] };

export function testAsKeepExact(): AsKeepExact {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined, b: "ok" };
}

export function testAsReqExact(): AsReqExact {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined, b: "ok" };
}

export function testAsWithIdx(): AsWithIdx {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { b: undefined };
}
