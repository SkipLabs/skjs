// Regression tests (#76): top-level `typeof expr.prop` must resolve properties
// on boxed primitives (`string`, `number`, `boolean`, etc.) and unions of
// boxed primitives/objects, matching both `tsc --strict` and SKJS inside
// function bodies.

const str = "hello";
const num = 42;
declare const mixed: string | { length: number };
declare const nullable: string | null;

// Currently rejected at top level by `TEnv::typeOfPropertyWith`.
// @skjs-expect-error Cannot access a property on non-object type '"hello"'
type StrLen = typeof str.length;
// @skjs-expect-error Cannot access a property on non-object type '42'
type NumToFixed = typeof num.toFixed;
// @skjs-expect-error Cannot access a property on non-object type '{ length: number; } | string'
type MixedLen = typeof mixed.length;

// Nullable union and missing primitive property must still error.
// @skjs-expect-error Cannot access a property on non-object type 'null | string'
type NullableLen = typeof nullable.length;
// @skjs-expect-error Cannot access a property on non-object type '"hello"'
type MissingProp = typeof str.nonexistent;

export function testTypes(
  a: StrLen,
  b: NumToFixed,
  c: MixedLen,
  d: NullableLen,
  e: MissingProp,
): void {
  void a;
  void b;
  void c;
  void d;
  void e;
}
