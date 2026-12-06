// Block-bodied arrow functions and closures must check `term.mayFallthrough`
// (like named functions), and synchronous closures nested inside `async`
// functions must not inherit `this.isAsync = true`.

// Pre-fix: annotated block-bodied closures discard `term` from `this.block`,
// silently accepting reachable end points on non-void and `never` return types.
function annotatedArrowMissingReturn(b: boolean): number {
  const f = (c: boolean): number => {
    if (c) {
      return 1;
    }
  };
  return f(b);
}

function annotatedArrowEmptyNonVoid(): number {
  const f = (): number => {};
  return f();
}

function annotatedArrowNeverReachableEnd(): never {
  const f = (): never => {};
  return f();
}

async function annotatedAsyncArrowMissingReturn(b: boolean): Promise<number> {
  const f = async (c: boolean): Promise<number> => {
    if (c) {
      return 1;
    }
  };
  return f(b);
}

// Pre-fix: unannotated block-bodied closures discard `term` from `this.block`,
// so implicit fallthrough never constrains the inferred return type.
function unannotatedArrowPartialReturn(b: boolean): number {
  const f = (c: boolean) => {
    if (c) {
      return 1;
    }
  };
  return f(b);
}

function unannotatedArrowEmptyAssignedToNumber(): number {
  const f = () => {};
  return f();
}

async function unannotatedAsyncArrowPartialReturn(b: boolean): Promise<number> {
  const f = async (c: boolean) => {
    if (c) {
      return 1;
    }
  };
  return f(b);
}

// Pre-fix: `anonFunction` sets `this.isAsync = true` for async closures but
// never resets `this.isAsync = false` for synchronous closures inside an async
// function, causing `return Promise.resolve(1)` to be unwrapped to `number`.
async function syncArrowInsideAsyncDoesNotUnwrapPromise(): Promise<number> {
  const f = (): number => {
    return Promise.resolve(1);
  };
  return f();
}

// Positive: annotated closures that return on all paths, return `void`,
// return `Promise<void>`, or never fall through.
function validAnnotatedArrows(b: boolean): void {
  const voidArrow = (): void => {};
  voidArrow();

  const asyncVoidArrow = async (): Promise<void> => {};
  const _p: Promise<void> = asyncVoidArrow();

  const allPathsReturn = (c: boolean): number => {
    if (c) {
      return 1;
    }
    return 2;
  };
  const _n: number = allPathsReturn(b);

  const neverThrows = (): never => {
    throw new Error("boom");
  };
  const _neverFn: () => never = neverThrows;
}

// Positive: unannotated closures with implicit fallthrough infer `void` (when
// there are no non-void returns) or `T | undefined` (when some paths return T).
function validUnannotatedArrows(b: boolean): void {
  const emptyArrow = () => {};
  emptyArrow();
  const _asVoid: () => void = emptyArrow;

  const bareReturnArrow = (c: boolean) => {
    if (c) {
      return;
    }
  };
  bareReturnArrow(b);
  const _bareAsVoid: (c: boolean) => void = bareReturnArrow;

  const partialReturn = (c: boolean) => {
    if (c) {
      return 1;
    }
  };
  const _maybeNum: number | undefined = partialReturn(b);

  const fullReturn = (c: boolean) => {
    if (c) {
      return 1;
    }
    return 2;
  };
  const _num: number = fullReturn(b);
}
