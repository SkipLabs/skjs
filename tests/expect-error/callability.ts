///////////////////////////////////////////////////////////////////////////////
// Callability modes: how object types track call/construct capability, and
// how `typeof x === "function"` / `typeof x === "object"` narrowing and
// assignability consume it (issue #774).
//
// Runtime ground truth (ECMA-262): `typeof v === "function"` iff v implements
// [[Call]]; every constructible value implements [[Call]] (a class constructor
// is typeof "function" even though invoking it without `new` throws).
///////////////////////////////////////////////////////////////////////////////

class C {
  a: number = 1;
}

class Empty {}

interface Iface {
  b: number;
}

///////////////////////////////////////////////////////////////////////////////
// Class-constructor values under typeof (issue #774)
///////////////////////////////////////////////////////////////////////////////

// A class-constructor value is typeof "function" at runtime (through its
// construct signature), so the true branch keeps F (#774).
function testCtorTypeofFunction(): string {
  const F = C;
  // @skjs-expect-warning This comparison is always true because 'typeof' always returns 'function' here
  if (typeof F === "function") {
    // @ts-expect-error Type of value is not assignable to the variable's type annotation
    const s: string = F;
    return s;
  }
  // @skjs-expect-error Unreachable code detected
  return "not a function";
}

// The dual: `typeof F === "object"` is always false for a constructor value
// (it is typeof "function"), so the else branch keeps F (#774).
function testCtorTypeofObjectElse(): void {
  const F = C;
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof F === "object") {
  } else {
    // @ts-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = F;
  }
}

// A constructor value is not invocable without `new`, and must stay that way
// even once typeof narrowing keeps it in the "function" branch.
function testCtorNotInvocable(): void {
  const F = C;
  // @ts-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type 'C' is constructable: did you mean to include 'new'?
  F();
}

function testCtorNew(): C {
  const F = C;
  return new F();
}

// A constructor value is typeof "function", so the "object" true branch
// excludes it entirely.
function testCtorTypeofObjectTrue(): void {
  const F = C;
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof F === "object") {
    const n: never = F;
  }
}

// ... and so does the else branch of typeof === "function".
function testCtorTypeofFunctionElse(): void {
  const F = C;
  // @skjs-expect-warning This comparison is always true because 'typeof' always returns 'function' here
  if (typeof F === "function") {
  } else {
    const n: never = F;
  }
}

// A union of a constructible and a callable arm: both are typeof "function",
// so the true branch keeps both and the else branch is empty.
function testCtorFnUnionTypeof(x: { new (): C } | (() => void)): void {
  // @skjs-expect-warning This comparison is always true because 'typeof' always returns 'function' here
  if (typeof x === "function") {
  } else {
    const n: never = x;
  }
}

// A construct signature does not provide a call signature: tsc rejects with
// TS2322 ("provides no match for the signature").
function testCtorToFnRejected(): () => C {
  // @ts-expect-error Type of returned value is not assignable to the function's return type
  return C;
}

// A constructor value satisfies a construct-signature object type.
function testCtorToNewSig(): { new (): C } {
  return C;
}

// A `{ new (): C }`-typed value is constructible, hence typeof "function" at
// runtime, so the true branch keeps it.
function testNewSigTypeofFunction(o: { new (): C }): void {
  // @skjs-expect-warning This comparison is always true because 'typeof' always returns 'function' here
  if (typeof o === "function") {
    // @ts-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = o;
  }
}

///////////////////////////////////////////////////////////////////////////////
// Unknown callability: structural object types admit callable inhabitants
///////////////////////////////////////////////////////////////////////////////

// `{}` admits callable inhabitants (testFnToEmptyObject below), so the
// "function" branch keeps it (tsc keeps it as Function).
function testEmptyTypeofFunction(o: {}): void {
  if (typeof o === "function") {
    // @ts-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = o;
  }
}

// The dual: a function stored in a `{}`-typed variable makes the else branch
// of `typeof o === "object"` reachable, so o survives there.
function testEmptyTypeofObjectElse(o: {}): void {
  if (typeof o === "object") {
  } else {
    // @ts-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = o;
  }
}

// Width subtyping: a function is assignable to the empty object type.
function testFnToEmptyObject(f: () => void): {} {
  return f;
}

// A function with matching extra properties inhabits `{ a: number }`
// (e.g. Object.assign(function () {}, { a: 1 })), so the true branch keeps
// the type. Stricter than tsc, which unsoundly narrows to never here — the
// value above then flows through a branch tsc claims is unreachable.
function testPropsTypeofFunction(o: { a: number }): void {
  if (typeof o === "function") {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = o;
  }
}

// Same for interface types: nothing prevents a callable inhabitant (tsc
// unsoundly narrows to never).
function testInterfaceTypeofFunction(o: Iface): void {
  if (typeof o === "function") {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = o;
  }
}

// The `object` keyword also admits callable inhabitants (functions are
// objects), so the "function" branch keeps it.
function testObjectKeywordTypeofFunction(o: object): void {
  if (typeof o === "function") {
    // @ts-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = o;
  }
}

// Once the "function" check fails, an unknown-callability branch strengthens
// to definitely-not-callable, so a subsequent "object" else drops it: after
// both tests fail nothing of `{}` remains. (The residual `never` ignores
// primitive inhabitants of `{}` — a pre-existing approximation, cf. #674 —
// tsc keeps `{}` here.)
function testStrengthenedAfterFunctionElse(o: {}): void {
  if (typeof o === "function") {
  } else {
    if (typeof o === "object") {
    } else {
      const n: never = o;
    }
  }
}

// Once the "function" check succeeds, callability is proven and recorded
// (#805), so a nested "object" check drops the branch: nothing of `{}`
// remains. Matches tsc ({} -> Function -> never).
function testProvenCallableThenObject(o: {}): void {
  if (typeof o === "function") {
    // @skjs-expect-warning This comparison is always false because the operand types do not overlap
    if (typeof o === "object") {
      const n: never = o;
    }
  }
}

// Same through a repeated "function" check: the inner else is unreachable.
function testProvenCallableThenFunctionElse(o: {}): void {
  if (typeof o === "function") {
    if (typeof o === "function") {
    } else {
      const n: never = o;
    }
  }
}

// A value proven callable by typeof is a valid instanceof right-hand side
// (tsc agrees: o narrows to Function).
function testProvenCallableInstanceofRhs(o: {}, x: unknown): void {
  if (typeof o === "function") {
    if (x instanceof o) {
    }
  }
}

// A value proven callable by typeof still reports the generic truthiness
// restriction, deliberately not the always-true diagnostic: TS2774 is the
// forgot-to-call heuristic, and provable callability without a signature is
// not invocable, so it cannot be a forgotten call.
function testProvenCallableTruthiness(o: {}): void {
  if (typeof o === "function") {
    // @skjs-expect-error A condition is expected to be of type boolean or a type with a single falsy value
    if (o) {
    }
  }
}

///////////////////////////////////////////////////////////////////////////////
// Definite non-callability: class instances and arrays keep precise narrowing
///////////////////////////////////////////////////////////////////////////////

// A class instance is not callable: the "function" branch is never.
function testInstanceTypeofFunction(c: C): void {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof c === "function") {
    const n: never = c;
  }
}

// Arrays (mutable and readonly) are never callable: the "function" branch is
// never.
function testArrayTypeofFunction(xs: number[]): void {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof xs === "function") {
    const n: never = xs;
  }
}

function testReadonlyArrayTypeofFunction(xs: readonly number[]): void {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof xs === "function") {
    const n: never = xs;
  }
}

function testTupleTypeofFunction(t: [number, string]): void {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof t === "function") {
    const n: never = t;
  }
}

// Values built by object-literal syntax (including spreads) are plain
// objects: never callable.
function testLiteralTypeofFunction(): void {
  const o = { a: 1 };
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof o === "function") {
    const n: never = o;
  }
}

function testSpreadTypeofFunction(f: () => void): void {
  // Spreading copies own enumerable properties only; the result is a plain
  // object even when the source is a function. (tsc types the spread as `{}`
  // and cannot prove the branch empty; SKJS can, soundly.)
  const o = { ...f };
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof o === "function") {
    const n: never = o;
  }
}

// The runtime enum object is a plain object: never callable.
enum En {
  A,
  B,
}

function testEnumObjectTypeofFunction(): void {
  const e = En;
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof e === "function") {
    const n: never = e;
  }
}

///////////////////////////////////////////////////////////////////////////////
// Assignability of functions to class-instance types
///////////////////////////////////////////////////////////////////////////////

// A known-callable value is not assignable to a class-instance type, even an
// empty one: class instances claim definitely-not-callable, and typeof
// narrowing relies on that claim (testInstanceTypeofFunction above). tsc
// accepts this (and then unsoundly narrows the instance type to never in the
// typeof-"function" branch the function makes reachable); SKJS is stricter
// and sound here.
function testFnToEmptyClass(f: () => void): Empty {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return f;
}

// Class types are nominal: a structurally matching object is not an instance
// (see class-nominal.ts), whatever its callability.
function testStructuralToClass(o: { a: number }): C {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o;
}

function testLiteralToClass(): C {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { a: 1 };
}

// Constructible values are typeof "function", so they are not assignable to
// class-instance types either (tsc accepts both, structurally; sound-stricter
// like testFnToEmptyClass).
function testNewSigToEmptyClass(o: { new (): C }): Empty {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o;
}

function testCtorToEmptyClass(): Empty {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return C;
}

// A constructor value in a condition reports the generic truthiness
// restriction, deliberately not the always-true diagnostic: TS2774 is the
// forgot-to-call heuristic, and a constructor value is not invocable, so it
// cannot be a forgotten call — tsc likewise reports nothing here.
function testCtorTruthiness(): void {
  const F = C;
  // @skjs-expect-error A condition is expected to be of type boolean or a type with a single falsy value
  if (F) {
  }
}

// Same for construct-signature values.
function testNewSigTruthiness(o: { new (): C }): void {
  // @skjs-expect-error A condition is expected to be of type boolean or a type with a single falsy value
  if (o) {
  }
}

///////////////////////////////////////////////////////////////////////////////
// Callable objects with properties
///////////////////////////////////////////////////////////////////////////////

// A hybrid intersection (callable with properties) stays callable and keeps
// its fields.
function testHybridIntersection(h: (() => void) & { a: number }): number {
  h();
  return h.a;
}

// An intersection of a callable and an array type is uninhabited: array
// exotic objects never implement [[Call]], so the branch drops and the type
// is never. (tsc keeps `(() => void) & number[]` structurally.)
function testArrayCallableIntersection(h: (() => void) & number[]): void {
  const n: never = h;
}

// A hybrid intersection with a class-instance type stays inhabited —
// Object.assign(function () {}, { a: 1 }) satisfies both sides structurally
// (the instance's definitely-not-callable mode is a brand-like
// approximation, not a proof). Matches tsc's `(() => void) & C`.
function testHybridClassIntersection(h: (() => void) & C): void {
  // @ts-expect-error Type of value is not assignable to the variable's type annotation
  const n: never = h;
}

// instanceof narrowing intersects with the class-instance type; the callable
// keeps its signature — the branch is reachable
// (Object.setPrototypeOf(f, C.prototype) makes `f instanceof C` true for a
// callable f). Matches tsc's `(() => void) & C`.
function testInstanceofCallable(f: () => void): void {
  if (f instanceof C) {
    // @ts-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = f;
  }
}

// Union of a callable and a plain object type: the "function" branch keeps
// the object arm (whose call signature is unknown), so the call is rejected.
// Stricter than tsc, which drops the arm and allows x() — unsound, since a
// function with an `a` property inhabits the second arm with an unrelated
// signature (e.g. Object.assign(function (): number { return 0; }, {a: 1})
// would be called as () => string).
function testUnionCallbackCall(x: (() => string) | { a: number }): void {
  if (typeof x === "function") {
    // @skjs-expect-error This expression is not callable
    // @skjs-expect-error-line2 Type '() => string | { a: number; }' may be callable, but its signature is unknown
    const s: string = x();
  }
}

// The call error is recoverable: checking continues at the known arms'
// signature (() => string — what tsc infers after dropping the object
// arm), so the recovered value and the code below it are still checked.
function testUnionCallRecoveryContinues(
  x: (() => string) | { a: number },
): void {
  if (typeof x === "function") {
    // @skjs-expect-error This expression is not callable
    const s: string = x();
    const n: number = s.length;
  }
}

// ... and the recovered return type really flows: string, not number.
function testUnionCallRecoveredType(x: (() => string) | { a: number }): void {
  if (typeof x === "function") {
    // @skjs-expect-error This expression is not callable
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const n: number = x();
  }
}
