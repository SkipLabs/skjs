// Regression tests (#76): top-level `typeof expr.prop` must resolve properties
// on boxed primitives (`string`, `number`, `boolean`, etc.) and unions of
// boxed primitives/objects, matching both `tsc --strict` and SKJS inside
// function bodies.

const str = "hello";
const num = 42;
declare const mixed: string | { length: number };
declare const nullable: string | null;

type StrLen = typeof str.length;
type NumToFixed = typeof num.toFixed;
type MixedLen = typeof mixed.length;

// Nullable union and missing primitive property must still error.
// @skjs-expect-error Cannot access a property on non-object type 'null | string'
type NullableLen = typeof nullable.length;
// @skjs-expect-error Property 'nonexistent' does not exist on this type
type MissingProp = typeof str.nonexistent;

export function testResolved(a: StrLen, b: NumToFixed, c: MixedLen): number {
  const _n1: number = a;
  const _n2: number = c;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const _bad: string = a;
  void _n1;
  void _n2;
  void _bad;
  void b;
  return a + c;
}

export function testErrors(d: NullableLen, e: MissingProp): void {
  void d;
  void e;
}
