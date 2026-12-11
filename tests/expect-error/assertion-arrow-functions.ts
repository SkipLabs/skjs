// Tests for arrow functions with explicit assertion return types
// (`(x: unknown): asserts x is T => { ... }` and `(x: boolean): asserts x => { ... }`).

type AssertStrFn = (x: unknown) => asserts x is string;
type AssertTruthyFn = (x: boolean) => asserts x;

function runWithStr(fn: AssertStrFn, x: string | number): string {
  fn(x);
  return x;
}

function runWithTruthy(fn: AssertTruthyFn, x: string | number): string {
  fn(typeof x === "string");
  return x;
}

function fail(msg: string): never {
  throw new Error(msg);
}

// 1. Valid `asserts x is string` arrow passed to a higher-order function.
function okArrowIsString(v: string | number): string {
  return runWithStr((x: unknown): asserts x is string => {
    if (typeof x !== "string") {
      throw new Error("not string");
    }
  }, v);
}

// 2. Valid `asserts x` arrow passed to a higher-order function.
function okArrowTruthy(v: string | number): string {
  return runWithTruthy((x: boolean): asserts x => {
    if (!x) {
      throw new Error("falsy");
    }
  }, v);
}

// 3. Valid `asserts x is string` arrow assigned to an annotated local and called.
function okArrowLocal(v: string | number): string {
  const check: AssertStrFn = (x: unknown): asserts x is string => {
    if (typeof x !== "string") {
      throw new Error("not string");
    }
  };
  check(v);
  return v;
}

// 4. Valid expression-body arrow returning `never`.
function okArrowExprNever(v: string | number): string {
  return runWithStr(
    (x: unknown): asserts x is string => fail("always throws"),
    v,
  );
}

// 5. Lying empty arrow body must be rejected.
function badArrowEmpty(): AssertStrFn {
  // @skjs-expect-error Assertion body does not establish that 'x' has type 'string'
  return (x: unknown): asserts x is string => {};
}

// 6. Lying expression-body arrow returning `undefined` must be rejected.
function badArrowExprUndefined(): AssertStrFn {
  // @skjs-expect-error Assertion body does not establish that 'x' has type 'string'
  return (x: unknown): asserts x is string => undefined;
}

// 7. Reassigning the asserted parameter inside an arrow must be rejected.
function badArrowReassign(): AssertStrFn {
  return (x: unknown): asserts x is string => {
    // @skjs-expect-error Cannot reassign asserted parameter 'x'
    // @skjs-expect-error-line2 Assertion signature declared here
    x = "ok";
    if (typeof x !== "string") {
      throw new Error("unreachable");
    }
  };
}

// 8. Default initializer on asserted arrow parameter must be rejected.
function badArrowDefault(): void {
  // @skjs-expect-error An asserted parameter cannot have a default value
  const f = (x: string | undefined = "hi"): asserts x is string => {
    if (typeof x !== "string") {
      throw new Error("unreachable");
    }
  };
  void f;
}

// 9. Async arrow with `asserts` must be rejected (TS1064).
function badArrowAsync(): void {
  // @ts-expect-error The return type of an async function must be the global Promise<T> type
  // @skjs-expect-error Not all code paths return a value, and the return type does not include 'undefined'
  const f = async (x: unknown): asserts x is string => {
    if (typeof x !== "string") {
      throw new Error("not string");
    }
  };
  void f;
}

// 10. `asserts this` on an arrow function must be rejected (arrow functions
//     capture lexical `this`, not a dynamic call-site receiver).
class ArrowThisBox {
  readonly value: string | null = null;
  make(): void {
    // @skjs-expect-error Assertion body does not establish the asserted predicate on 'this'
    const f = (): asserts this is { readonly value: string } => {
      if (this.value === null) {
        throw new Error("null");
      }
    };
    void f;
  }
}

export {
  okArrowIsString,
  okArrowTruthy,
  okArrowLocal,
  okArrowExprNever,
  badArrowEmpty,
  badArrowExprUndefined,
  badArrowReassign,
  badArrowDefault,
  badArrowAsync,
  ArrowThisBox,
};
