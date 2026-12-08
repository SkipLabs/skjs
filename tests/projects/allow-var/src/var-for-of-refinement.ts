// Pinning test for object field refinement invalidation on `for (var o of ...)`
// loop bindings under `allowVar`.

interface Box {
  a: number | null;
}

export function forOfVarCallMutation(objs: Box[], mutate: () => void): number {
  for (var o of objs) {
    if (o.a !== null) {
      mutate();
      // Currently UNSOUNDLY accepted: `mutate()` may set `o.a = null`.
      return o.a;
    }
  }
  return 0;
}

export function forOfVarPropertyWrite(objs: Box[], alias: Box): number {
  for (var o of objs) {
    if (o.a !== null) {
      alias.a = null;
      // Currently UNSOUNDLY accepted: `alias` may alias `o`.
      return o.a;
    }
  }
  return 0;
}

export function forOfVarNoMutationPreserved(objs: Box[]): number {
  for (var o of objs) {
    if (o.a !== null) {
      return o.a;
    }
  }
  return 0;
}
