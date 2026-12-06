// Pinning tests for RHS narrowing on nullish coalescing (`??`) and nullish
// coalescing assignment (`??=`). On the fallback path, the LHS is known to be
// nullish (`null | undefined`), while calls and alias writes in the RHS must
// still invalidate mutable/field refinements soundly.

function takesNull(x: null): string {
  return "null";
}

function takesUndef(x: undefined): string {
  return "undef";
}

function takesNullish(x: null | undefined): string {
  return x === null ? "null" : "undef";
}

function runNull(_sideEffect: void, x: null): string {
  return "done";
}

function runNullAfterWrite(_sideEffect: string, x: null): string {
  return "done";
}

// 1. Local variable narrowing on `??` fallback path.
function localStringOrNull(x: string | null): string {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return x ?? takesNull(x);
}

function localStringOrUndef(x: string | undefined): string {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return x ?? takesUndef(x);
}

function localStringOrNullOrUndef(x: string | null | undefined): string {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return x ?? takesNullish(x);
}

function localNullOrUndefSplit(x: string | null | undefined): string {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return x ?? (x === null ? "null" : takesUndef(x));
}

function localUnknown(x: unknown): unknown {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return x ?? takesNullish(x);
}

// 2. Direct property narrowing on `??` fallback path.
function fieldStringOrNull(o: { v: string | null }): string {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return o.v ?? takesNull(o.v);
}

function fieldOptional(o: { v?: string }): string {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return o.v ?? takesUndef(o.v);
}

type TaggedNullish =
  | { kind: "a"; v: string }
  | { kind: "b"; v: null; bVal: number };

function useB(u: { kind: "b"; v: null; bVal: number }): string {
  return "b";
}

function fieldDiscriminatedUnion(u: TaggedNullish): string {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return u.v ?? useB(u);
}

// 3. Nullish coalescing assignment (`??=`) RHS narrowing.
function assignLocalNullish(x: string | null): string {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return (x ??= takesNull(x));
}

function assignFieldNullish(o: { v: string | null }): string {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return (o.v ??= takesNull(o.v));
}

// 4. Soundness: calls and alias writes in RHS must invalidate mutable local
//    and field refinements (stricter than tsc, which unsoundly accepts these).
function callInvalidatesCapturedLocal(x: string | null): string {
  const mut = (): void => {
    x = "mutated";
  };
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return x ?? runNull(mut(), x);
}

function callInvalidatesField(o: { v: string | null }): string {
  const mut = (): void => {
    o.v = "mutated";
  };
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return o.v ?? runNull(mut(), o.v);
}

function aliasWriteInvalidatesField(o: { v: string | null }): string {
  const alias = o;
  const setAlias = (): void => {
    alias.v = "mutated";
  };
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return o.v ?? runNull(setAlias(), o.v);
}

function directAliasWriteInvalidatesField(o: { v: string | null }): string {
  const alias = o;
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return o.v ?? runNullAfterWrite((alias.v = "mutated"), o.v);
}

// 5. Soundness: optional chain `o?.v` can be nullish because `o` is nullish OR
//    because `o.v` is nullish, so neither `o` nor `o.v` may be narrowed to null.
function optionalChainDoesNotNarrowBase(
  o: { v: string | null } | null,
): string {
  // @ts-expect-error Argument is not assignable to the parameter's type
  return o?.v ?? takesNull(o);
}
