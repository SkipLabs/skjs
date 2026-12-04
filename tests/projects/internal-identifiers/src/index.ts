// Pinning test for SKJS-internal identifiers (`SKJS_*` and `__SKJS_*`).
// Outside `@types/skjs`, direct references or declarations using SKJS-internal
// identifiers should be rejected unless `--allow-internal-names` is enabled.
// Public user-facing types backed by internal names (e.g. `Closed<T>`, tuples,
// `Object.assign`, `Array.prototype.sort`) must continue working.

// --- Direct use of internal types in type position ---

function useClosed(x: SKJS_Closed<{ readonly a: number }>): number {
  return x.a;
}

declare function useUnsound(): SKJS_Unsound<number, "test">;

declare function useIgnorable(): SKJS_Ignorable<number>;

function useTupleBase(x: SKJS_Tuple<number>): number {
  return x.length;
}

function useReadonlyTupleBase(x: SKJS_ReadonlyTuple<number>): number {
  return x.length;
}

function useArrayAndTupleBase(x: SKJS_ArrayAndTupleBase<number>): number {
  return x.length;
}

// --- Direct use of internal brand fields ---

type FakeArray = { readonly __SKJS_isArray: true };
type FakeFunction = { readonly __SKJS_isFunction: true };

// --- Direct use of test/debug intrinsics in value position ---

function useDebugIntrinsics(): void {
  __SKJS_show(1);
  __SKJS_show_expanded(1);
}

// --- Redeclaring / shadowing internal names ---

type SKJS_CustomType = number;
const SKJS_CustomVal: number = 1;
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
