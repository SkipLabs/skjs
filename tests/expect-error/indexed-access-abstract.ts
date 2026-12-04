// Abstract indexed access `T[K]` during generic type-alias validation currently
// collapses to concrete `unknown` (`TType::top`), losing abstractness and any
// constraint upper bound (SkipLabs/skjs#76).

// 1. `keyof T[K]` and `keyof T["a"]` currently emit false SKJS2090 warnings
// because `T[K]` / `T["a"]` collapses to concrete `unknown`.
// @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
type KeyOfVal<T, K extends keyof T> = keyof T[K];

type KeyOfField<T extends { readonly a: { readonly x: number } }> =
  // @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
  keyof T["a"];

// 2. `Record<T["k"], number>` currently fails during alias validation because
// `T["k"]` collapses to `unknown` instead of preserving `T`'s constraint `string`.
// @skjs-expect-error Type argument does not satisfy the constraint
type RecordOfField<T extends { readonly k: string }> = Record<T["k"], number>;

// Nested indexed access `T["a"]["b"]` fails with missing property 'b' because
// `T["a"]` collapsed to `unknown` instead of preserving `{ readonly b: string }`.
type RecordOfNestedField<T extends { readonly a: { readonly b: string } }> =
  // @skjs-expect-error Property 'b' does not exist on this type
  Record<T["a"]["b"], number>;

// 3. `{ [P in T["k"]]: number }` currently fails with SKJS9030 because
// `T["k"]` collapses to concrete `unknown` instead of remaining abstract.
type MappedOfField<T extends { readonly k: string }> = {
  // @skjs-expect-error This mapped type key shape is not yet supported by SKJS
  [P in T["k"]]: number;
};

// 4. `Record<Obj[K], number>` where `K extends keyof Obj` and every value of
// `Obj` is a valid PropertyKey currently fails during alias validation.
type KeyTable = { readonly a: "x"; readonly b: "y" };
// @skjs-expect-error Type argument does not satisfy the constraint
type RecordOfLookup<K extends keyof KeyTable> = Record<KeyTable[K], number>;

// 5. Invalid constraint (`boolean` is not assignable to `PropertyKey`) must
// still be rejected at definition time.
// @skjs-expect-error Type argument does not satisfy the constraint
type BadRecordOfBoolField<T extends { readonly k: boolean }> = Record<
  T["k"],
  number
>;

// 6. Concrete instantiations work once valid definitions are accepted.
function testInstantiations(): void {
  const k1: KeyOfVal<{ readonly a: { readonly x: number } }, "a"> = "x";
  void k1;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const k1Bad: KeyOfVal<{ readonly a: { readonly x: number } }, "a"> = "y";
  void k1Bad;

  const k2: KeyOfField<{
    readonly a: { readonly x: number; readonly y: string };
  }> = "y";
  void k2;

  const r1: RecordOfField<{ readonly k: "foo" | "bar" }> = { foo: 1, bar: 2 };
  void r1;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const r1Bad: RecordOfField<{ readonly k: "foo" | "bar" }> = { foo: 1 };
  void r1Bad;

  const r2: RecordOfNestedField<{
    readonly a: { readonly b: "p" | "q" };
  }> = { p: 1, q: 2 };
  void r2;

  const m1: MappedOfField<{ readonly k: "u" | "v" }> = { u: 1, v: 2 };
  void m1;

  const r3: RecordOfLookup<"a"> = { x: 42 };
  void r3;
}

// 7. Concrete `keyof T["a"]` when `T` is actually `{ readonly a: unknown }`
// still warns with SKJS2090 at the instantiation site.
// @skjs-expect-warning Applying 'keyof' to 'unknown' always yields 'never'; use 'never' directly or narrow the operand first
type KeyOfUnknownField<T extends { readonly a: unknown }> = keyof T["a"];
type InstUnknownField = KeyOfUnknownField<{ readonly a: unknown }>;
function checkInstUnknownField(k: InstUnknownField): number {
  return k;
}
