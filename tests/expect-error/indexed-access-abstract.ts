// Abstract indexed access `T[K]` during generic type-alias validation preserves
// its abstract `TParam`s and (when resolvable) its constraint upper bound
// instead of collapsing to concrete `unknown` (SkipLabs/skjs#76).

// 1. `keyof T[K]` and `keyof T["a"]` stay abstract during alias validation —
// no false SKJS2090 warning.
type KeyOfVal<T, K extends keyof T> = keyof T[K];

type KeyOfField<T extends { readonly a: { readonly x: number } }> =
  keyof T["a"];

// 2. `Record<T["k"], number>` validates cleanly because `T["k"]` preserves
// `T`'s constraint upper bound `string` while staying abstract.
type RecordOfField<T extends { readonly k: string }> = Record<T["k"], number>;

// Nested indexed access `T["a"]["b"]` preserves `{ readonly b: string }` -> `string`.
type RecordOfNestedField<T extends { readonly a: { readonly b: string } }> =
  Record<T["a"]["b"], number>;

// 3. `{ [P in T["k"]]: number }` stays abstract during alias validation and
// evaluates concretely at instantiation sites.
type MappedOfField<T extends { readonly k: string }> = {
  [P in T["k"]]: number;
};

// 4. `Record<Obj[K], number>` where `K extends keyof Obj` and every value of
// `Obj` is a valid PropertyKey validates cleanly.
type KeyTable = { readonly a: "x"; readonly b: "y" };
type RecordOfLookup<K extends keyof KeyTable> = Record<KeyTable[K], number>;

// 5. Invalid constraint (`boolean` is not assignable to `PropertyKey`) is
// still rejected at definition time.
// @skjs-expect-error Type argument does not satisfy the constraint
type BadRecordOfBoolField<T extends { readonly k: boolean }> = Record<
  T["k"],
  number
>;

// 6. Concrete instantiations work cleanly.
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

// 7. Generic `keyof T["a"]` with `T extends { readonly a: unknown }` does not
// falsely warn at definition time (a concrete instantiation may narrow `a` to
// an object), while instantiating with `{ readonly a: unknown }` still yields `never`.
type KeyOfUnknownField<T extends { readonly a: unknown }> = keyof T["a"];
type InstUnknownField = KeyOfUnknownField<{ readonly a: unknown }>;
function checkInstUnknownField(k: InstUnknownField): number {
  return k;
}
