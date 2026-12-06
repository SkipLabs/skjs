// Regression tests (#76 / #897): intersecting two non-subsumed, non-disjoint
// template literal patterns (e.g. `` `a${string}` `` and `` `${string}b` ``)
// currently under-approximates to `never` in `TPrimString::inter`:
// - In control-flow narrowing (`if (x === y)`), this unsoundly narrows `x` to
//   `never`, allowing `"ab"` to be returned as `number` at runtime.
// - In explicit `&` type intersections, this silently collapses an inhabited
//   type (`"ab"` belongs to both) to `never` instead of reporting an error.

type PrefixA = `a${string}`;
type SuffixB = `${string}b`;

// 1. Control-flow narrowing soundness hole: currently narrows `x` to `never`.
export function testUnsoundNarrow(x: PrefixA, y: SuffixB): number {
  if (x === y) {
    return x;
  }
  return 0;
}

// 2. Explicit `&` intersection of non-subsumed, overlapping patterns currently
// collapses silently to `never`.
type Both = PrefixA & SuffixB;

export function testUnsoundParam(x: Both): number {
  return x;
}

export function testBothValue(): Both {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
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
