// Tests for `return <never>` inside bodied assertion functions.
// Returning a `never`-typed expression (such as `return fail(...)`) can never
// complete normally and must not trigger `SKJS2083`, matching
// `checkActiveTypePred`.

function fail(msg: string): never {
  throw new Error(msg);
}

function assertStrViaReturnNever(x: unknown): asserts x is string {
  if (typeof x !== "string") {
    return fail("not string");
  }
}

function assertTruthyViaReturnNever(x: boolean): asserts x {
  if (!x) {
    return fail("falsy");
  }
}

export { assertStrViaReturnNever, assertTruthyViaReturnNever };
