// Edge cases where mapped types previously lost homomorphic modifiers,
// exact optionality, or colliding numeric/string literal keys (SkipLabs/skjs#76).

// 1. Homomorphic mapped types with `as` currently omit `exactHomomorphicValue`,
//    so `T[K]` on an optional property leaks `| undefined` even under `-?`.
type KeepAllAs<T> = { [K in keyof T as K]: T[K] };
type ReqAllAs<T> = { [K in keyof T as K]-?: T[K] };

function testExactHomomorphicAs(
  req: ReqAllAs<{ a?: number }>,
  keep: KeepAllAs<{ a?: number }>,
): number {
  __SKJS_show_expanded(req, "{ a: number | undefined; }");
  __SKJS_show_expanded(keep, "{ a?: number | undefined; }");
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return req.a;
}
