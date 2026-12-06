// Pinning tests for existential TParam handling and read-only compatibilityProbe
// in primitive-inhabitance queries (#982 follow-up).

// 1. Generic structural shapes that CAN be inhabited by a primitive for some
// instantiation of T currently slip through `admitsPrimitiveKind` because
// rigid TParams fail `boxed <: target`.

// Currently accepted (unsound: `genericLenToObject<number>("hi")` launders `"hi"` into `object`).
function genericLenToObject<T>(x: { readonly length: T }): object {
  return x;
}

// Currently accepted (unsound: `"length" in "hi"` throws TypeError at runtime).
function genericLenIn<T>(x: { readonly length: T }): boolean {
  return "other" in x;
}

// Currently emits a false always-false warning and narrows `typeof x === "string"` to `never`.
function genericLenTypeof<T>(x: { readonly length: T }): never | undefined {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof x === "string") {
    return x;
  }
  return undefined;
}

// Currently narrows falsy branch to `never` (unsound: `""` reaches `never`).
function genericLenFalsy<T>(x: { readonly length: T }): void {
  // @skjs-expect-error A condition is expected to be of type boolean or a type with a single falsy value
  if (x) {
  } else {
    const n: never = x;
  }
}

// Currently keeps `length` required in spread (unsound: `{ ..."" }` omits `length`).
function genericLenSpread<T>(x: { readonly length: T }): { length: T } {
  return { ...x };
}

// Contravariant TParam: `T = never` satisfies `T extends string` and `never <: number | undefined`,
// so `genericContraToObject<never>(42)` launders `42` into `object`.
// Currently accepted (unsound).
function genericContraToObject<T extends string>(x: {
  toFixed(d?: T): string;
}): object {
  return x;
}

// Covariant union-constrained TParam: `T = string` lets `42` inhabit the shape.
// Currently accepted (unsound).
function genericReturnUnionToObject<T extends string | number>(x: {
  toFixed(d?: number): T;
}): object {
  return x;
}

// Invariant TParam inside mutable array: `T = string` lets `"a,b"` inhabit the shape.
// Currently accepted (unsound).
function genericInvariantArrToObject<T>(x: {
  split(sep: string): T[];
}): object {
  return x;
}

// Equality overlap & narrowing: `x === "hi"` currently emits a false no-overlap warning.
function genericEqLiteral<T>(x: { readonly length: T }): string {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (x === "hi") {
    return x;
  }
  return "";
}

function genericEqUnionLiteral<T>(x: { readonly length: T } | null): string {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (x === "hi") {
    return x;
  }
  return "";
}

// 2. Live-subst TVar mutation leak: overlap check on an unbound candidate TVar
// currently queries subtyping on the live substitution instead of a detached
// compatibility probe, triggering an inference-read error on `box === "hi"`.
declare function makeLenBox<T>(): { readonly length: T };
declare function checkLenBox<T>(b: { readonly length: T }, v: T): T;

function testNoTVarLeakDuringInference(): string {
  const box = makeLenBox();
  // @skjs-expect-error A type projection or expansion could not be established without changing inference; add an explicit type annotation
  if (box === "hi") {
    return "hi";
  }
  return checkLenBox(box, "hello");
}

// 3. Preservation: generic shapes that NO instantiation of T allows a primitive
// to inhabit must remain accepted as non-primitive objects.
function constrainedStringLenToObject<T extends string>(x: {
  readonly length: T;
}): object {
  return x;
}

function constrainedNumRetToObject<T extends number>(x: {
  toFixed(d?: number): T;
}): object {
  return x;
}

function constrainedArrToObject<T extends number>(x: {
  split(sep: string): T[];
}): object {
  return x;
}

function methodBoundGenericToObject(x: { id<U>(u: U): U }): object {
  return x;
}

function correlatedMethodToObject<T>(x: { charAt(pos: T): T }): object {
  return x;
}

function genericIdentity<T>(x: { readonly length: T }): { readonly length: T } {
  return x;
}

function genericToUnknownLen<T>(x: { readonly length: T }): {
  readonly length: unknown;
} {
  return x;
}
