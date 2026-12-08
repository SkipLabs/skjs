///////////////////////////////////////////////////////////////////////////////
// Tests for `exactHomomorphicKey` scoping in homomorphic mapped types with
// `as` clauses:
//   1. Literal-key lookups (`TOpt["a"]`) keep `| undefined`.
//   2. Required source keys indexing an unrelated optional object (`TOptStr[K]`)
//      keep `| undefined` (both bare and `-?`), unless `+?` makes the output
//      property optional.
//   3. Nested mapped-`as` inside an outer homomorphic mapped type uses its own
//      key `Q` instead of inheriting the outer `exactHomomorphicKey` (`K`),
//      preserving exact optionality on `Inner[Q]`.
///////////////////////////////////////////////////////////////////////////////

type TOpt = { a?: number; b: string };
type TReq = { a: number };
type TOptStr = { a?: string };
type WithIdx = { [k: string]: number; a?: number };

// 1. Literal-key lookup inside a homomorphic mapped-`as` type keeps
//    `| undefined` (matching `tsc --strict --exactOptionalPropertyTypes`).
type AsLiteralKey = { [K in keyof TOpt as K]: TOpt["a"] };

export function testAsLiteralKeyRequired(): AsLiteralKey {
  return { b: undefined };
}

export function testAsLiteralKeyOptional(): AsLiteralKey {
  return { a: undefined, b: 1 };
}

// 2. Required source key indexing an unrelated optional object in mapped-`as`
//    keeps `| undefined` (both bare and `-?`), unless `+?` makes the output
//    property optional.
type AsReqOther = { [K in keyof TReq as K]: TOptStr[K] };
type AsReqOtherMinus = { [K in keyof TReq as K]-?: TOptStr[K] };
type AsReqOtherPlus = { [K in keyof TReq as K]+?: TOptStr[K] };

export function testAsReqOther(): AsReqOther {
  return { a: undefined };
}

export function testAsReqOtherMinus(): AsReqOtherMinus {
  return { a: undefined };
}

export function testAsReqOtherPlus(): AsReqOtherPlus {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined };
}

// 3. Nested mapped-`as` inside an outer homomorphic mapped type uses its own
//    key `Q` and keeps exact optionality on `Inner[Q]`.
type NestedMappedAs = {
  [K in keyof { x?: number }]: {
    [Q in keyof { a?: string } as Q]: { a?: string }[Q];
  };
};

export function testNestedMappedAs(): NestedMappedAs {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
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
