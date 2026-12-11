// Tests for object field refinement invalidation on `for (var o of ...)`
// loop bindings under `allowVar`.

interface Box {
  a: number | null;
}

export function forOfVarCallMutation(objs: Box[], mutate: () => void): number {
  for (var o of objs) {
    if (o.a !== null) {
      mutate();
      // @skjs-expect-error Type of returned value is not assignable to the function's return type
      return o.a;
    }
  }
  return 0;
}

export function forOfVarPropertyWrite(objs: Box[], alias: Box): number {
  for (var o of objs) {
    if (o.a !== null) {
      alias.a = null;
      // @skjs-expect-error Type of returned value is not assignable to the function's return type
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
