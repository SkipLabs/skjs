// Pinning tests for `return <never>` inside bodied assertion functions.
// Returning a `never`-typed expression (such as `return fail(...)`) can never
// complete normally and should not trigger `SKJS2083`, matching
// `checkActiveTypePred`.

function fail(msg: string): never {
  throw new Error(msg);
}

function assertStrViaReturnNever(x: unknown): asserts x is string {
  if (typeof x !== "string") {
    // @skjs-expect-error Assertion body does not establish that 'x' has type 'string'
    return fail("not string");
  }
}

function assertTruthyViaReturnNever(x: boolean): asserts x {
  if (!x) {
    // @skjs-expect-error Assertion body does not establish that 'x' is truthy
    return fail("falsy");
  }
}

export { assertStrViaReturnNever, assertTruthyViaReturnNever };
