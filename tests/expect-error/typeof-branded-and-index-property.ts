// Regression test (#76): top-level `typeof expr.prop` resolves brand fields on
// branded primitives (without stripping `clause.brands`) and index-signature
// properties (with SKJS's sound `| undefined` read type), while rejecting
// missing properties on `Closed<T>`.

type UserId = string & { readonly __brand: "UserId" };
declare const userId: UserId;
declare const optBranded: string & { readonly __tag?: "A" };
declare const dict: { [k: string]: number };
declare const closedObj: Closed<{ a: number }>;

type BrandTag = typeof userId.__brand;
type OptBrandTag = typeof optBranded.__tag;
type DictFoo = typeof dict.foo;
type BrandLen = typeof userId.length;

// Missing property on Closed<T> (never-valued index) must still error.
// @skjs-expect-error Property 'missing' does not exist on this type
type ClosedMissing = typeof closedObj.missing;

export function testBrandTag(x: BrandTag): "UserId" {
  const _ok: BrandTag = "UserId";
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bad: BrandTag = "Other";
  void _ok;
  void _bad;
  return x;
}

export function testOptBrandTag(x: OptBrandTag): "A" | undefined {
  const _ok1: OptBrandTag = "A";
  const _ok2: OptBrandTag = undefined;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bad: OptBrandTag = "B";
  void _ok1;
  void _ok2;
  void _bad;
  return x;
}

export function testDictFoo(x: DictFoo): number | undefined {
  const _ok1: DictFoo = 1;
  const _ok2: DictFoo = undefined;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bad: number = x;
  void _ok1;
  void _ok2;
  void _bad;
  return x;
}

export function testLen(n: BrandLen): number {
  return n;
}
