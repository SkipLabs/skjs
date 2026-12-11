// Block-bodied arrow functions and closures must check `term.mayFallthrough`
// (like named functions), and synchronous closures nested inside `async`
// functions must not inherit `this.isAsync = true`.

function annotatedArrowMissingReturn(b: boolean): number {
  // @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
  const f = (c: boolean): number => {
    if (c) {
      return 1;
    }
  };
  return f(b);
}

function annotatedArrowEmptyNonVoid(): number {
  // @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
  const f = (): number => {};
  return f();
}

function annotatedArrowNeverReachableEnd(): never {
  // @ts-expect-error A function returning 'never' cannot have a reachable end point
  const f = (): never => {};
  return f();
}

async function annotatedAsyncArrowMissingReturn(b: boolean): Promise<number> {
  // @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
  const f = async (c: boolean): Promise<number> => {
    if (c) {
      return 1;
    }
  };
  return f(b);
}

function unannotatedArrowPartialReturn(b: boolean): number {
  const f = (c: boolean) => {
    if (c) {
      return 1;
    }
  };
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return f(b);
}

function unannotatedArrowEmptyAssignedToNumber(): number {
  const f = () => {};
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return f();
}

async function unannotatedAsyncArrowPartialReturn(b: boolean): Promise<number> {
  const f = async (c: boolean) => {
    if (c) {
      return 1;
    }
  };
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return f(b);
}

async function syncArrowInsideAsyncDoesNotUnwrapPromise(): Promise<number> {
  const f = (): number => {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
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
