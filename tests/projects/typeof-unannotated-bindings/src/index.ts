// Regression test: `TEnv::unannotatedVarType` materializes resolved scratch
// TVars and strips synthetic object-literal excess indexes so concrete
// initializers (`[1, 2]`, `{ a: 1, b: "hi" }`, `[{ x: 1 }]`) preserve their
// exact inferred types in `typeof`, while under-constrained initializers
// (`[]`, `new Map()`) report SKJS2091 instead of silently collapsing to
// `unknown` (#76).

let numArr = [1, 2];
let obj = { a: 1, b: "hi" };
let nested = [{ x: 1 }];
let emptyArr = [];
let bareMap = new Map();
let concreteMap = new Map<string, number>();
let fn = (x: number) => x + 1;

type TNumArr = typeof numArr;
type TObj = typeof obj;
type TNested = typeof nested;
// @skjs-expect-error Cannot infer a concrete type for 'emptyArr'; add an explicit type annotation
type TEmptyArr = typeof emptyArr;
// @skjs-expect-error Cannot infer a concrete type for 'bareMap'; add an explicit type annotation
type TBareMap = typeof bareMap;
type TConcreteMap = typeof concreteMap;
type TFn = typeof fn;

export function testNumArr(a: TNumArr): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bogus: TNumArr = 123;
  const _len: number = a.length;
  const _el: number | undefined = a[0];
  void _bogus;
  void _len;
  void _el;
}

export function testObj(o: TObj): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bogus: TObj = 123;
  const _a: number = o.a;
  const _b: string = o.b;
  void _bogus;
  void _a;
  void _b;
}

export function testNested(xs: TNested): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bogus: TNested = 123;
  const _len: number = xs.length;
  const _first: { x: number } | undefined = xs[0];
  void _bogus;
  void _len;
  void _first;
}

export function testEmptyArr(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bogus: TEmptyArr = 123;
  void _bogus;
}

export function testBareMap(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bogus: TBareMap = 123;
  void _bogus;
}

export function testAlreadyConcrete(m: TConcreteMap, f: TFn): number {
  const _v: number | undefined = m.get("a");
  void _v;
  return f(1);
}

// Value-position references to unannotated top-level `let`/`var` bindings in
// conformance / `allowToplevelLetVar` mode currently leak raw scratch `TVar`s
// from `toplevelVarInitType`'s throwaway `Subst`, allowing unsound cross-function
// writes and reads on `emptyArr` and `bareMap` (#76).
export function testValuePositionEmptyArrPushNum(): void {
  emptyArr.push(1);
}

export function testValuePositionEmptyArrReadStr(): string | undefined {
  return emptyArr[0];
}

export function testValuePositionConcreteValueRefs(): number {
  const _el: number | undefined = numArr[0];
  // Currently `obj.a` leaks an unmaterialized scratch TVar, failing even `number`.
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _a: number = obj.a;
  void _el;
  return _a;
}
