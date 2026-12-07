// Regression tests (#76 / #897): intersecting two non-subsumed, non-disjoint
// template literal patterns (e.g. `` `a${string}` `` and `` `${string}b` ``):
// - In control-flow narrowing (`if (x === y)`), must over-approximate soundly
//   (keeping `PrefixA`) rather than narrowing `x` to `never`.
// - In explicit `&` type intersections, must report `SKJS9050` rather than
//   silently collapsing an inhabited type (`"ab"`) to `never`.

type PrefixA = `a${string}`;
type SuffixB = `${string}b`;

// 1. Control-flow narrowing keeps `PrefixA` (sound over-approximation).
export function testUnsoundNarrow(x: PrefixA, y: SuffixB): number {
  if (x === y) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
  return 0;
}

// 2. Explicit `&` intersection of non-subsumed, overlapping patterns is
// rejected as unsupported instead of silently collapsing to `never`.
// @skjs-expect-error Intersection of template literal pattern types is not supported by SKJS
type Both = PrefixA & SuffixB;

// @skjs-expect-error Intersection of template literal pattern types is not supported by SKJS
export function testUnsoundParam(x: Both): number {
  return x;
}

// @skjs-expect-error Intersection of template literal pattern types is not supported by SKJS
export function testBothValue(): Both {
  return "ab";
}

// 3. Subsumed pattern intersections remain exact (no error).
type Narrowed = `a${number}` & `a${string}`;

export function testSubsumed(): Narrowed {
  return "a42";
}

export function testSubsumedBad(): Narrowed {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "ahello";
}

// 4. Provably disjoint pattern intersections (conflicting prefix or suffix)
// remain exact `never` (no error).
type DisjointPrefix = `a${string}` & `b${string}`;
type DisjointSuffix = `${string}x` & `${string}y`;

export function testDisjoint(a: DisjointPrefix, b: DisjointSuffix): never {
  void a;
  return b;
}

// 5. Union-pattern intersection where one branch is subsumed and the other is
// provably disjoint reduces cleanly.
type Filtered = (`a${string}` | `b${string}`) & `a${string}`;

export function testFiltered(): Filtered {
  return "a_ok";
}

export function testFilteredBad(): Filtered {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return "b_no";
}
