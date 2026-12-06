// Regression tests (#76): `exactHomomorphicValue` must not leak into nested
// template literal interpolations (`${T[K]}`), required source keys
// (`{ [K in keyof { a: number }]: { a?: string }[K] }`), or indexed accesses
// using a key other than the mapped key parameter (`TOpt["a"]`).

type TOpt = { a?: number; b: string };
type TReq = { a: number };
type TOptStr = { a?: string };
type TOptLit = { a?: "hi" };

// 1. Template literal interpolation inside a homomorphic mapped type must see
// `T[K]` with `| undefined`, producing `"hi" | "undefined"` rather than `"hi"`.
type HomomorphicTemplate = { [K in keyof TOptLit]: `${TOptLit[K]}` };

export function testHomomorphicTemplate(): HomomorphicTemplate {
  // Currently fails because `normalizeTemplate` did not clear `exactHomomorphicValue`.
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: "undefined" };
}

// 2. When the mapped key is required in the homomorphic source (`TReq.a`),
// indexing an unrelated object with an optional property (`TOptStr[K]`) must
// keep `| undefined`.
type RequiredSourceOtherOptional = { [K in keyof TReq]: TOptStr[K] };
type RequiredSourceOtherOptionalMinus = { [K in keyof TReq]-?: TOptStr[K] };
type RequiredSourceOtherOptionalPlus = { [K in keyof TReq]+?: TOptStr[K] };

export function testRequiredSourceOtherOptional(): RequiredSourceOtherOptional {
  // Currently fails because `exactHomomorphicValue` fired even when `srcMod.isOptional` is false.
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined };
}

export function testRequiredSourceOtherOptionalMinus(): RequiredSourceOtherOptionalMinus {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined };
}

export function testRequiredSourceOtherOptionalPlus(): RequiredSourceOtherOptionalPlus {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined };
}

// 3. Indexing by a literal key (`TOpt["a"]`) rather than the mapped key `K`
// must keep `| undefined` (especially on required key `b`).
type LiteralKeyInHomomorphic = { [K in keyof TOpt]: TOpt["a"] };

export function testLiteralKeyInHomomorphic(): LiteralKeyInHomomorphic {
  // Currently fails because `exactHomomorphicValue` stripped `undefined` from `TOpt["a"]`.
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { b: undefined };
}

export function testLiteralKeyInHomomorphicBoth(): LiteralKeyInHomomorphic {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined, b: 1 };
}

// 4. Genuine homomorphic cases that must keep exact optionality (no regression).
type KeepExact = { [K in keyof TOpt]: TOpt[K] };
type ReqExact = { [K in keyof TOpt]-?: TOpt[K] };
type KeepUnionExact = { [K in keyof TOpt]: TOpt[K] | null };

export function testKeepExact(): KeepExact {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined, b: "ok" };
}

export function testReqExact(): ReqExact {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined, b: "ok" };
}

export function testKeepUnionExact(): KeepUnionExact {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: undefined, b: "ok" };
}
