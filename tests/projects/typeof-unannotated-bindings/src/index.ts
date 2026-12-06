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
// conformance / `allowToplevelLetVar` mode must materialize scratch `TVar`s
// from `toplevelVarInitType` and report SKJS2091 when a genuinely unbound
// scratch `TVar` remains (#76).
export function testValuePositionEmptyArrPushNum(): void {
  // @skjs-expect-error Cannot infer a concrete type for 'emptyArr'; add an explicit type annotation
  // @skjs-expect-error Cannot access a property on type 'never'
  emptyArr.push(1);
}

export function testValuePositionEmptyArrReadStr(): string | undefined {
  // @skjs-expect-error Cannot infer a concrete type for 'emptyArr'; add an explicit type annotation
  // @skjs-expect-error Cannot access a property on type 'never'
  return emptyArr[0];
}

export function testValuePositionEmptyArrRef(): void {
  // @skjs-expect-error Cannot infer a concrete type for 'emptyArr'; add an explicit type annotation
  const _a = emptyArr;
  void _a;
}

export function testValuePositionConcreteValueRefs(): number {
  const _el: number | undefined = numArr[0];
  const _a: number = obj.a;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bad: string = obj.a;
  void _el;
  void _bad;
  return _a;
}

// Branded primitive literals on open object fields must NOT widen in `typeof`.
type BrandedOne = 1 & { readonly __brand: "One" };
type BrandedRole = "admin" & { readonly __brand: "Role" };
declare const brandedOne: BrandedOne;
declare const brandedRole: BrandedRole;
let brandedNumBox = { v: brandedOne };
let brandedStrBox = { r: brandedRole };
type TBrandedNumBox = typeof brandedNumBox;
type TBrandedStrBox = typeof brandedStrBox;

export function testBrandedLiteralTypeofRejectsWidened(
  twoBranded: number & { readonly __brand: "One" },
): TBrandedNumBox {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { v: twoBranded };
}

export function testBrandedStringTypeofRejectsWidened(
  otherRole: string & { readonly __brand: "Role" },
): TBrandedStrBox {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { r: otherRole };
}

export function testBrandedLiteralTypeofAcceptsExact(): [
  TBrandedNumBox,
  TBrandedStrBox,
] {
  return [{ v: brandedOne }, { r: brandedRole }];
}
