// Regression tests (#76): mapped-type `as` clause evaluation edge cases
// (multi-pattern `PDMixed` distribution, self-referential `extAst` during
// conditional distribution, and shadowed `tparamKeyOfTargets` inside `as`).

// 1. Multi-pattern `PDMixed` unions (`a_${string}` | `b_${string}`) currently
// are NOT split into individual pattern atoms in `TEnv::concreteUnionMembersFrom`,
// so `K extends \`a_${string}\`` evaluates to `false` on the whole union and
// silently drops `"ok"`.
type KeepA<K extends string> = {
  [P in "x" as K extends `a_${string}` ? "ok" : never]: number;
};

type KeptPurePats = KeepA<`a_${string}` | `b_${string}`>;
type KeptMixedLitPats = KeepA<`a_${string}` | `b_${string}` | "lit">;

export function testKeptPurePatsMissing(): KeptPurePats {
  // Currently accepted because KeptPurePats silently collapsed to `{}`.
  return {};
}

export function testKeptMixedLitPatsMissing(): KeptMixedLitPats {
  // Currently accepted because the two patterns were lumped together into one atom.
  return {};
}

export function testKeptPurePatsKey(): keyof KeptPurePats {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "ok";
}
