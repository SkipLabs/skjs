// Regression tests (#76): mapped-type `as` clause evaluation edge cases
// (multi-pattern `PDMixed` distribution, self-referential `extAst` during
// conditional distribution, and shadowed `tparamKeyOfTargets` inside `as`).

// 1. Multi-pattern `PDMixed` unions (`a_${string}` | `b_${string}`) distribute
// over each individual pattern atom in `TEnv::concreteUnionMembersFrom`,
// producing `{ ok: number }`.
type KeepA<K extends string> = {
  [P in "x" as K extends `a_${string}` ? "ok" : never]: number;
};

type KeptPurePats = KeepA<`a_${string}` | `b_${string}`>;
type KeptMixedLitPats = KeepA<`a_${string}` | `b_${string}` | "lit">;

export function testKeptPurePatsOk(): KeptPurePats {
  return { ok: 1 };
}

export function testKeptPurePatsMissing(): KeptPurePats {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

export function testKeptMixedLitPatsMissing(): KeptMixedLitPats {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

export function testKeptPurePatsKey(): keyof KeptPurePats {
  return "ok";
}

// 2. When `extAst` references the distributed naked type parameter `K`,
// `TEnv::normalizeConcreteConditional` re-normalizes `extAst` per distributed
// atom (`K = atom`), matching `tsc` (`keyof EmptyFromSelfExt` is `never`).
type SelfExt<K extends string> = {
  [P in "x" as K extends (K extends "a" ? "b" : "a") ? K : never]: number;
};
type EmptyFromSelfExt = SelfExt<"a" | "b">;

export function testSelfExtKey(): keyof EmptyFromSelfExt {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "a";
}

// 3. Shadowing an outer `K extends keyof T` as the mapped key of a mapped type
// with an `as` clause clears `K` from `tparamKeyOfTargets` before evaluating
// `asType`, so `{ [Q in K]: number }` inside `as` does not inherit `Outer`'s
// optionality and preserves `"kept"`.
type OuterWithOpt = { readonly a?: number; b: string };
type ShadowInAs<T, K extends keyof T> = {
  [K in "a" as { [Q in K]: number } extends { a: number }
    ? "kept"
    : never]: number;
};
type ShadowedRes = ShadowInAs<OuterWithOpt, keyof OuterWithOpt>;

export function testShadowInAsOk(): ShadowedRes {
  return { kept: 1 };
}

export function testShadowInAsMissing(): ShadowedRes {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

export function testShadowInAsKey(): keyof ShadowedRes {
  return "kept";
}
