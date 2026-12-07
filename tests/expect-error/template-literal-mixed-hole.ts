// Regression tests (#76 / #897): a template literal hole that unions a
// whole-primitive (`number` / `bigint`) with a template literal pattern
// (e.g. `` `x_${number | `#${string}`}` ``) must preserve both the primitive
// hole and the spliced pattern siblings.

type MixedNumPat = `x_${number | `#${string}`}`;
type MixedBigPatLit = `k_${bigint | `pre_${string}` | "auto"}`;
type MixedBothPat = `z_${number | bigint | `@${string}`}`;

export function testNumBranch(): MixedNumPat {
  return "x_42";
}

export function testPatBranch(): MixedNumPat {
  return "x_#abc";
}

export function testUnsoundNarrow(x: MixedNumPat): `x_${number}` {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

export function testBigLitBranches(): void {
  const a: MixedBigPatLit = "k_100";
  const b: MixedBigPatLit = "k_auto";
  void a;
  void b;
}

export function testBigPatBranch(): MixedBigPatLit {
  return "k_pre_foo";
}

export function testBothNumBranch(): MixedBothPat {
  return "z_3.14";
}

export function testBothPatBranch(): MixedBothPat {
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
