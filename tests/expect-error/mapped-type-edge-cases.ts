// Edge cases where mapped types previously lost homomorphic modifiers,
// exact optionality, or colliding numeric/string literal keys (SkipLabs/skjs#76).

// 1. Homomorphic mapped types with `as` preserve `exactHomomorphicValue`, so
//    `T[K]` on an optional property does not leak `| undefined` under `-?` or
//    identity remapping.
type KeepAllAs<T> = { [K in keyof T as K]: T[K] };
type ReqAllAs<T> = { [K in keyof T as K]-?: T[K] };

function testExactHomomorphicAs(
  req: ReqAllAs<{ a?: number }>,
  keep: KeepAllAs<{ a?: number }>,
): number {
  __SKJS_show_expanded(req, "{ a: number; }");
  __SKJS_show_expanded(keep, "{ a?: number; }");
  return req.a;
}

// 2. `K extends keyof T` preserves homomorphic `readonly` / `?` modifiers when
//    an `as` clause is present, and `readonly [k: string]` keeps the remapped
//    `number` index readonly.
type PickRemap<T, K extends keyof T> = { [P in K as `k_${P & string}`]: T[P] };
type RoStrIdx = { readonly [k: string]: number };

function testPickRemapReadonly(
  x: PickRemap<{ readonly a: number; b?: string }, "a" | "b">,
): void {
  __SKJS_show_expanded(x, "{ readonly k_a: number; k_b?: string; }");
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x.k_a = 42;
}

function testRemapRoStringIndexNumberWrite(x: KeepAllAs<RoStrIdx>): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  x[0] = 1;
}
