// Pinning tests for `var` write tracking in `CaptureWrites` and `for..in`
// soundness/precision (follow-up to SkipLabs/skjs#841).

// === 1. `for..in` rebinding soundness via `var` ===

// Currently UNSOUNDLY accepted: `CaptureWrites` calls `markUnknown` on
// `Bind(BKVar(), ...)` without recording `obj` in `namePos`, so `ForInOf`'s
// plain-identifier root check misses `var obj = other` across iterations.
export function forInRootRebindAfterReadViaVar(
  obj: Record<string, number>,
  other: Record<string, number>,
): number {
  let sum = 0;
  for (const k in obj) {
    const v = obj[k]!;
    sum += v;
    var obj = other;
  }
  return sum;
}

// Currently UNSOUNDLY accepted: same-iteration `var obj = other` rebinds the
// `for..in` collection without marking `forInContext` impure.
export function forInRootRebindBeforeReadViaVar(
  obj: Record<string, number>,
  other: Record<string, number>,
): number {
  let sum = 0;
  for (const k in obj) {
    var obj = other;
    const v = obj[k]!;
    sum += v;
  }
  return sum;
}

// Currently UNSOUNDLY accepted: `var k = "missing"` overwrites the `for..in`
// key variable without marking `forInContext` impure.
export function forInKeyRebindViaVar(obj: Record<string, number>): number {
  let sum = 0;
  for (var k in obj) {
    var k = "missing";
    const v = obj[k]!;
    sum += v;
  }
  return sum;
}

// Currently UNSOUNDLY accepted: destructuring `var { obj } = wrap` rebinds
// the `for..in` root across iterations without recording `obj` in `namePos`.
export function forInRootDestructureRebindViaVar(
  obj: Record<string, number>,
  wrap: { obj: Record<string, number> },
): number {
  let sum = 0;
  for (const k in obj) {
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

// Currently falsely rejected because `CaptureWrites` calls `markUnknown` on
// `var tmp = i`, which triggers `forgetLoopObjectRefinements` on `o.a`.
export function loopHarmlessVarPreservesRefinement(o: {
  a: number | null;
}): number {
  if (o.a === null) return 0;
  for (let i = 0; i < 3; i++) {
    var tmp = i;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.a;
}

// Currently falsely rejected because `CaptureWrites` calls `markUnknown` on
// `var tmp = 1`, making the outer captured binding `x` appear writable.
export function closureHarmlessVarPreservesOuterNarrowing(
  x: number | string,
): number {
  if (typeof x !== "number") return 0;
  const readX = (): number => {
    var tmp = 1;
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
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
