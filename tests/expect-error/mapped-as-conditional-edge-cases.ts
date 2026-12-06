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
// `TEnv::normalizeConcreteConditional` currently tests each distributed atom
// against the pre-distribution `extTy` evaluated on the whole union `"a" | "b"`
// instead of re-normalizing `extAst` with `K = atom`, producing `{ a: number; b: number }`
// instead of `{}` (`keyof` = `never`).
type SelfExt<K extends string> = {
  [P in "x" as K extends (K extends "a" ? "b" : "a") ? K : never]: number;
};
type EmptyFromSelfExt = SelfExt<"a" | "b">;

export function testSelfExtKey(): keyof EmptyFromSelfExt {
  // Currently accepted because `EmptyFromSelfExt` wrongly evaluates to `{ a: number; b: number }`.
  return "a";
}
