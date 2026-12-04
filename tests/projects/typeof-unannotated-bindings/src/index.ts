// Pinning test: `TEnv::unannotatedVarType` currently uses shallow
// `expandTVarsForPp` and silently falls back to `unknown` whenever any scratch
// TVar remains (breaking concrete array/object literals like `[1, 2]` and
// `{ a: 1 }`, and silently widening under-constrained initializers like `[]`
// and `new Map()` to `unknown` without an error, #76).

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
type TEmptyArr = typeof emptyArr;
type TBareMap = typeof bareMap;
type TConcreteMap = typeof concreteMap;
type TFn = typeof fn;

export function testNumArr(a: TNumArr): void {
  // Currently `TNumArr` silently collapsed to `unknown`.
  const _bogus: TNumArr = 123;
  // @skjs-expect-error Cannot access a property on type 'TNumArr'
  const _len: number = a.length;
  void _bogus;
  void _len;
}

export function testObj(o: TObj): void {
  // Currently `TObj` silently collapsed to `unknown`.
  const _bogus: TObj = 123;
  // @skjs-expect-error Cannot access a property on type 'TObj'
  const _a: number = o.a;
  void _bogus;
  void _a;
}

export function testNested(xs: TNested): void {
  // Currently `TNested` silently collapsed to `unknown`.
  const _bogus: TNested = 123;
  // @skjs-expect-error Cannot access a property on type 'TNested'
  const _len: number = xs.length;
  void _bogus;
  void _len;
}

export function testEmptyArr(): void {
  // Currently `TEmptyArr` silently collapsed to `unknown` with no diagnostic.
  const _bogus: TEmptyArr = 123;
  void _bogus;
}

export function testBareMap(): void {
  // Currently `TBareMap` silently collapsed to `unknown` with no diagnostic.
  const _bogus: TBareMap = 123;
  void _bogus;
}

export function testAlreadyConcrete(m: TConcreteMap, f: TFn): number {
  const _v: number | undefined = m.get("a");
  void _v;
  return f(1);
}
