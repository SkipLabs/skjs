// Regression tests (#76 / #897): a template literal hole that unions a
// whole-primitive (`number` / `bigint`) with a template literal pattern
// (e.g. `` `x_${number | `#${string}`}` ``) currently drops the pattern
// sibling in `TEnv::templateHoleFrom`, silently collapsing to `` `x_${number}` ``.

type MixedNumPat = `x_${number | `#${string}`}`;
type MixedBigPatLit = `k_${bigint | `pre_${string}` | "auto"}`;
type MixedBothPat = `z_${number | bigint | `@${string}`}`;

export function testNumBranch(): MixedNumPat {
  return "x_42";
}

export function testPatBranch(): MixedNumPat {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "x_#abc";
}

export function testUnsoundNarrow(x: MixedNumPat): `x_${number}` {
  return x;
}

export function testBigLitBranches(): void {
  const a: MixedBigPatLit = "k_100";
  const b: MixedBigPatLit = "k_auto";
  void a;
  void b;
}

export function testBigPatBranch(): MixedBigPatLit {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "k_pre_foo";
}

export function testBothNumBranch(): MixedBothPat {
  return "z_3.14";
}

export function testBothPatBranch(): MixedBothPat {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "z_@bar";
}

export function testRejectPlain(): MixedNumPat {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "x_plain";
}

export function testRejectOther(): MixedBigPatLit {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "k_other";
}
