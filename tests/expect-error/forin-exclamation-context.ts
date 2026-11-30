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
      // Shadowed `k` is not the loop key
      // @skjs-expect-error The non-null assertion operator '!' is not allowed
      const val: number = v[k]!;
    }
  }
}

function testShadowIterableVar(v: { [key: string]: number }): void {
  for (const k in v) {
    {
      const v: { [key: string]: number } = {};
      // Shadowed `v` is a different object
      // @skjs-expect-error The non-null assertion operator '!' is not allowed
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
      // Shadowed `obj` is a different object
      // @skjs-expect-error The non-null assertion operator '!' is not allowed
      const val: number = obj.field[k]!;
    }
  }
}

///////////////////////////////////////////////////////////////////////////////
// 2. Closures / arrow functions inside for..in
///////////////////////////////////////////////////////////////////////////////

function testClosureExprBodyEscapes(v: {
  [key: string]: number;
}): () => number {
  let saved: () => number = () => 0;
  for (const k in v) {
    // Closure may run later after `v` is mutated
    // @skjs-expect-error The non-null assertion operator '!' is not allowed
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
      // Closure may run later after `v` is mutated
      // @skjs-expect-error The non-null assertion operator '!' is not allowed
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
    // Safe: uncalled closure body does not taint the enclosing for..in loop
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
    // `await` suspends execution and allows concurrent mutation
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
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
    // `for..of` invokes iterator hooks
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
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
      // On i=1, `someFunc()` from i=0 already ran
      // @skjs-expect-error The non-null assertion operator '!' is not allowed here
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
      // On iter 2, `someFunc()` from iter 1 already ran
      // @skjs-expect-error The non-null assertion operator '!' is not allowed here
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
    // On iter 2, `v` points to `other` while `k` is from original `v`
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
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
    // On iter 2, `swap()` rebound `v` to `other`
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = v[k]!;
    swap();
  }
}

function testDotIterableFieldReassignedAfterBang(
  obj: { field: { [key: string]: number } },
  other: { [key: string]: number },
): void {
  for (const k in obj.field) {
    // On iter 2, `obj.field` points to `other`
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = obj.field[k]!;
    obj.field = other;
  }
}

function testDotIterableCallAfterBang(obj: {
  field: { [key: string]: number };
}): void {
  for (const k in obj.field) {
    // On iter 2, `someFunc()` may have replaced `obj.field`
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
    const val: number = obj.field[k]!;
    someFunc();
  }
}

function testDotIterableRootReassignedAfterBang(
  obj: { field: { [key: string]: number } },
  otherObj: { field: { [key: string]: number } },
): void {
  for (const k in obj.field) {
    // On iter 2, `obj` points to `otherObj`
    // @skjs-expect-error The non-null assertion operator '!' is not allowed here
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
