///////////////////////////////////////////////////////////////////////////////
// Tests for for-in v[k]! context soundness:
// - lexical shadowing of key or iterable root
// - closure / function boundaries
// - await and for..of side effects
// - inner loops with side effects
// - loop back-edge rebinding/mutation of the iterable itself
///////////////////////////////////////////////////////////////////////////////

declare function someFunc(): void;

declare const GLOBAL_DICT: { [key: string]: number };

///////////////////////////////////////////////////////////////////////////////
// 1. Lexical shadowing of key variable or iterable root
///////////////////////////////////////////////////////////////////////////////

function testShadowKeyVar(v: { [key: string]: number }): void {
  for (const k in v) {
    {
      const k = "missing";
      // PIN: shadowed `k` is not the loop key; currently accepted unsoundly
      const val: number = v[k]!;
    }
  }
}

function testShadowIterableVar(v: { [key: string]: number }): void {
  for (const k in v) {
    {
      const v: { [key: string]: number } = {};
      // PIN: shadowed `v` is a different object; currently accepted unsoundly
      const val: number = v[k]!;
    }
  }
}

function testShadowDottedIterableRoot(obj: {
  field: { [key: string]: number };
}): void {
  for (const k in obj.field) {
    {
      const obj: { field: { [key: string]: number } } = { field: {} };
      // PIN: shadowed `obj` is a different object; currently accepted unsoundly
      const val: number = obj.field[k]!;
    }
  }
}

///////////////////////////////////////////////////////////////////////////////
// 2. Closures / arrow functions / function expressions inside for..in
///////////////////////////////////////////////////////////////////////////////

function testClosureExprBodyEscapes(v: {
  [key: string]: number;
}): () => number {
  let saved: () => number = () => 0;
  for (const k in v) {
    // PIN: closure may run later after `v` is mutated; currently accepted unsoundly
    const fn = (): number => v[k]!;
    saved = fn;
  }
  return saved;
}

function testClosureBlockBodyEscapes(v: {
  [key: string]: number;
}): () => number {
  let saved: () => number = () => 0;
  for (const k in v) {
    const fn = (): number => {
      // PIN: closure may run later after `v` is mutated; currently accepted unsoundly
      return v[k]!;
    };
    saved = fn;
  }
  return saved;
}

function testUncalledClosureDoesNotTaintOuter(v: {
  [key: string]: number;
}): void {
  for (const k in v) {
    const _helper = (): void => {
      someFunc();
    };
    // PIN: uncalled closure body currently leaks markForInImpure to outer for..in
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = v[k]!;
  }
}

///////////////////////////////////////////////////////////////////////////////
// 3. `await` and `for..of` side effects before v[k]!
///////////////////////////////////////////////////////////////////////////////

async function testAwaitBeforeBang(
  v: { [key: string]: number },
  p: Promise<void>,
): Promise<void> {
  for (const k in v) {
    await p;
    // PIN: `await` suspends execution and allows concurrent mutation; currently accepted unsoundly
    const val: number = v[k]!;
  }
}

async function testAwaitOfBangSafe(v: {
  [key: string]: Promise<number>;
}): Promise<void> {
  for (const k in v) {
    // Safe: v[k]! is evaluated before `await` suspends
    const val: number = await v[k]!;
  }
}

function testForOfBeforeBang(
  v: { [key: string]: number },
  xs: Array<number>,
): void {
  for (const k in v) {
    for (const _x of xs) {
      // iterator protocol runs arbitrary code
    }
    // PIN: `for..of` invokes iterator hooks; currently accepted unsoundly
    const val: number = v[k]!;
  }
}

///////////////////////////////////////////////////////////////////////////////
// 4. Inner loops with side effects (back-edge runs before v[k]! on iter 2+)
///////////////////////////////////////////////////////////////////////////////

function testInnerForWithCallBeforeBangOnNextIter(v: {
  [key: string]: number;
}): void {
  for (const k in v) {
    for (let i = 0; i < 2; i++) {
      // PIN: on i=1, `someFunc()` from i=0 already ran; currently accepted unsoundly
      const val: number = v[k]!;
      someFunc();
    }
  }
}

function testInnerWhileWithCallBeforeBangOnNextIter(v: {
  [key: string]: number;
}): void {
  for (const k in v) {
    let done = false;
    while (!done) {
      // PIN: on iter 2, `someFunc()` from iter 1 already ran; currently accepted unsoundly
      const val: number = v[k]!;
      someFunc();
      done = true;
    }
  }
}

function testInnerPureWhileSafe(
  v: { [key: string]: number },
  cond: boolean,
): void {
  for (const k in v) {
    while (cond) {
      // Safe: inner loop has no calls or writes
      const val: number = v[k]!;
    }
  }
}

///////////////////////////////////////////////////////////////////////////////
// 5. Loop back-edge rebinding / mutation of the iterable itself
///////////////////////////////////////////////////////////////////////////////

function testReassignIterableAfterBang(
  v: { [key: string]: number },
  other: { [key: string]: number },
): void {
  for (const k in v) {
    // PIN: on iter 2, `v` points to `other` while `k` is from original `v`; currently accepted unsoundly
    const val: number = v[k]!;
    v = other;
  }
}

function testCapturedIterableReboundByCallAfterBang(
  init: { [key: string]: number },
  other: { [key: string]: number },
): void {
  let v: { [key: string]: number } = init;
  const swap = (): void => {
    v = other;
  };
  for (const k in v) {
    // PIN: on iter 2, `swap()` rebound `v` to `other`; currently accepted unsoundly
    const val: number = v[k]!;
    swap();
  }
}

function testDotIterableFieldReassignedAfterBang(
  obj: { field: { [key: string]: number } },
  other: { [key: string]: number },
): void {
  for (const k in obj.field) {
    // PIN: on iter 2, `obj.field` points to `other`; currently accepted unsoundly
    const val: number = obj.field[k]!;
    obj.field = other;
  }
}

function testDotIterableCallAfterBang(obj: {
  field: { [key: string]: number };
}): void {
  for (const k in obj.field) {
    // PIN: on iter 2, `someFunc()` may have replaced `obj.field`; currently accepted unsoundly
    const val: number = obj.field[k]!;
    someFunc();
  }
}

function testDotIterableRootReassignedAfterBang(
  obj: { field: { [key: string]: number } },
  otherObj: { field: { [key: string]: number } },
): void {
  for (const k in obj.field) {
    // PIN: on iter 2, `obj` points to `otherObj`; currently accepted unsoundly
    const val: number = obj.field[k]!;
    obj = otherObj;
  }
}

///////////////////////////////////////////////////////////////////////////////
// Positive controls: must stay accepted
///////////////////////////////////////////////////////////////////////////////

function testSimpleIterablePropertyWriteAfterBangSafe(v: {
  [key: string]: number;
}): void {
  for (const k in v) {
    // Safe: mutating a property of `v` after reading does not rebind `v`
    const val: number = v[k]!;
    v[k] = val + 1;
  }
}

function testConstGlobalIterableCallAfterBangSafe(): void {
  for (const k in GLOBAL_DICT) {
    // Safe: `GLOBAL_DICT` is a top-level `const` and cannot be rebound by `someFunc()`
    const val: number = GLOBAL_DICT[k]!;
    someFunc();
  }
}
