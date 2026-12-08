// Pinning tests for object field refinement invalidation on `catch (e)`
// bindings: `Try` currently binds `e` with `hasDeclaredContract = false`, so
// `forgetObjectRefinements` skips `e` after `e instanceof Box && e.a !== null`
// and lets narrowed fields unsoundly survive calls and property writes.

class Box {
  a: number | null = 1;
}

export function catchCallMutation(
  mightThrow: () => void,
  mutate: () => void,
): number {
  try {
    mightThrow();
  } catch (e) {
    if (e instanceof Box && e.a !== null) {
      mutate();
      // Currently UNSOUNDLY accepted: `mutate()` may set `e.a = null`.
      return e.a;
    }
  }
  return 0;
}

export function catchPropertyWrite(mightThrow: () => void, alias: Box): number {
  try {
    mightThrow();
  } catch (e) {
    if (e instanceof Box && e.a !== null) {
      alias.a = null;
      // Currently UNSOUNDLY accepted: `alias` may alias `e`.
      return e.a;
    }
  }
  return 0;
}

// Precision: `e instanceof Box` alone (no field refinement) survives calls,
// matching `function f(e: unknown)`.
export function catchInstanceofPreserved(
  mightThrow: () => void,
  mutate: () => void,
): number | null {
  try {
    mightThrow();
  } catch (e) {
    if (e instanceof Box) {
      mutate();
      return e.a;
    }
  }
  return 0;
}

// Precision: without intervening calls or writes, field narrowing still holds.
export function catchNoMutationPreserved(mightThrow: () => void): number {
  try {
    mightThrow();
  } catch (e) {
    if (e instanceof Box && e.a !== null) {
      return e.a;
    }
  }
  return 0;
}
