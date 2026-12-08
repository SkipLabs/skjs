// Pinning tests for object field refinement invalidation on `for..of` loop
// bindings: `bindLoopVar` currently passes `hasDeclaredContract = false`, so
// `forgetObjectRefinements` skips `for (const/let o of objs)` bindings and
// lets narrowed fields unsoundly survive calls and property writes.

interface Box {
  a: number | null;
}

export function forOfConstCallMutation(
  objs: Box[],
  mutate: () => void,
): number {
  for (const o of objs) {
    if (o.a !== null) {
      mutate();
      // Currently UNSOUNDLY accepted: `mutate()` may set `o.a = null`.
      return o.a;
    }
  }
  return 0;
}

export function forOfConstPropertyWrite(objs: Box[], alias: Box): number {
  for (const o of objs) {
    if (o.a !== null) {
      alias.a = null;
      // Currently UNSOUNDLY accepted: `alias` may alias `o`.
      return o.a;
    }
  }
  return 0;
}

export function forOfLetCallMutation(objs: Box[], mutate: () => void): number {
  for (let o of objs) {
    if (o.a !== null) {
      mutate();
      // Currently UNSOUNDLY accepted: `mutate()` may set `o.a = null`.
      return o.a;
    }
  }
  return 0;
}

export function forOfDestructuredCallMutation(
  wrappers: { box: Box }[],
  mutate: () => void,
): number {
  for (const { box } of wrappers) {
    if (box.a !== null) {
      mutate();
      // Currently UNSOUNDLY accepted: `mutate()` may set `box.a = null`.
      return box.a;
    }
  }
  return 0;
}

// Precision: without intervening calls or writes, narrowing still holds.
export function forOfNoMutationPreserved(objs: Box[]): number {
  for (const o of objs) {
    if (o.a !== null) {
      return o.a;
    }
  }
  return 0;
}

// Precision: reading into a local before calling preserves the narrowed value.
export function forOfCopyBeforeCallPreserved(
  objs: Box[],
  mutate: () => void,
): number {
  for (const o of objs) {
    if (o.a !== null) {
      const n = o.a;
      mutate();
      return n;
    }
  }
  return 0;
}
