// Tests for `var` write tracking in `CaptureWrites` and `for..in`
// soundness/precision (follow-up to SkipLabs/skjs#841).

// === 1. `for..in` rebinding soundness via `var` ===

export function forInRootRebindAfterReadViaVar(
  obj: Record<string, number>,
  other: Record<string, number>,
): number {
  let sum = 0;
  for (const k in obj) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const v = obj[k]!;
    sum += v;
    var obj = other;
  }
  return sum;
}

export function forInRootRebindBeforeReadViaVar(
  obj: Record<string, number>,
  other: Record<string, number>,
): number {
  let sum = 0;
  for (const k in obj) {
    var obj = other;
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const v = obj[k]!;
    sum += v;
  }
  return sum;
}

export function forInKeyRebindViaVar(obj: Record<string, number>): number {
  let sum = 0;
  for (var k in obj) {
    var k = "missing";
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const v = obj[k]!;
    sum += v;
  }
  return sum;
}

export function forInRootDestructureRebindViaVar(
  obj: Record<string, number>,
  wrap: { obj: Record<string, number> },
): number {
  let sum = 0;
  for (const k in obj) {
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const v = obj[k]!;
    sum += v;
    var { obj } = wrap;
  }
  return sum;
}

// === 2. Precision: harmless `var` should not mark writes unknown ===

export function forInHarmlessVarAllowed(obj: Record<string, number>): number {
  let sum = 0;
  for (var k in obj) {
    var tmp = 1;
    const v = obj[k]!;
    sum += v + tmp;
  }
  return sum;
}

export function loopHarmlessVarPreservesRefinement(o: {
  a: number | null;
}): number {
  if (o.a === null) return 0;
  for (let i = 0; i < 3; i++) {
    var tmp = i;
  }
  return o.a;
}

export function closureHarmlessVarPreservesOuterNarrowing(
  x: number | string,
): number {
  if (typeof x !== "number") return 0;
  const readX = (): number => {
    var tmp = 1;
    return x + tmp;
  };
  return readX();
}

// === 3. Soundness preservation: `var` writes still widen loops & closures ===

export function loopVarRedeclStillWidens(cond: boolean): number {
  var x: number | string = 1;
  for (let i = 0; i < 3; i++) {
    if (cond) {
      var x: number | string = "a";
    }
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

export function closureCapturedVarRedeclWidens(): number {
  var x: number | string = 1;
  const g = () => x;
  var x: number | string = "a";
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return g();
}

export function forOfVarRebindsOuterNarrowed(arr: (number | string)[]): number {
  var x: number | string = 1;
  for (var x of arr) {
    void x;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}
