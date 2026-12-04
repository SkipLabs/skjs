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
