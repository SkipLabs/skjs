// Tests that SKJS-internal identifiers (`SKJS_*` and `__SKJS_*`) are rejected
// outside `@types/skjs` unless `--allow-internal-names` is enabled, while
// public user-facing types backed by internal names continue working.

// --- Direct use of internal types in type position ---

// @skjs-expect-error Identifier 'SKJS_Closed' is reserved for SKJS internals and cannot be used outside '@types/skjs'
function useClosed(x: SKJS_Closed<{ readonly a: number }>): number {
  return x.a;
}

// @skjs-expect-error Identifier 'SKJS_Unsound' is reserved for SKJS internals and cannot be used outside '@types/skjs'
declare function useUnsound(): SKJS_Unsound<number, "test">;

// @skjs-expect-error Identifier 'SKJS_Ignorable' is reserved for SKJS internals and cannot be used outside '@types/skjs'
declare function useIgnorable(): SKJS_Ignorable<number>;

// @skjs-expect-error Identifier 'SKJS_Tuple' is reserved for SKJS internals and cannot be used outside '@types/skjs'
function useTupleBase(x: SKJS_Tuple<number>): number {
  return x.length;
}

// @skjs-expect-error Identifier 'SKJS_ReadonlyTuple' is reserved for SKJS internals and cannot be used outside '@types/skjs'
function useReadonlyTupleBase(x: SKJS_ReadonlyTuple<number>): number {
  return x.length;
}

// @skjs-expect-error Identifier 'SKJS_ArrayAndTupleBase' is reserved for SKJS internals and cannot be used outside '@types/skjs'
function useArrayAndTupleBase(x: SKJS_ArrayAndTupleBase<number>): number {
  return x.length;
}

// --- Direct use of internal brand fields ---

// @skjs-expect-error Identifier '__SKJS_isArray' is reserved for SKJS internals and cannot be used outside '@types/skjs'
type FakeArray = { readonly __SKJS_isArray: true };
// @skjs-expect-error Identifier '__SKJS_isFunction' is reserved for SKJS internals and cannot be used outside '@types/skjs'
type FakeFunction = { readonly __SKJS_isFunction: true };

// --- Direct use of test/debug intrinsics in value position ---

function useDebugIntrinsics(): void {
  // @skjs-expect-error Identifier '__SKJS_show' is reserved for SKJS internals and cannot be used outside '@types/skjs'
  __SKJS_show(1);
  // @skjs-expect-error Identifier '__SKJS_show_expanded' is reserved for SKJS internals and cannot be used outside '@types/skjs'
  __SKJS_show_expanded(1);
}

// --- Redeclaring / shadowing internal names ---

// @skjs-expect-error Identifier 'SKJS_CustomType' is reserved for SKJS internals and cannot be used outside '@types/skjs'
type SKJS_CustomType = number;
// @skjs-expect-error Identifier 'SKJS_CustomVal' is reserved for SKJS internals and cannot be used outside '@types/skjs'
const SKJS_CustomVal: number = 1;
// @skjs-expect-error Identifier '__SKJS_customFn' is reserved for SKJS internals and cannot be used outside '@types/skjs'
function __SKJS_customFn(): void {}

// --- String literals containing SKJS_ / __SKJS_ are allowed ---

const okStr1: string = "SKJS_Closed";
const okStr2: string = "__SKJS_show";

// --- Public user-facing types backed by SKJS_* must continue working ---

function usePublicClosed(x: Closed<{ readonly a: number }>): number {
  return x.a;
}

function usePublicTuples(
  t: [number, string],
  rt: readonly [number, string],
): number {
  return t[0] + rt[0];
}

function usePublicStdlib(arr: Array<number>): typeof Object.assign {
  arr.sort();
  return Object.assign;
}
