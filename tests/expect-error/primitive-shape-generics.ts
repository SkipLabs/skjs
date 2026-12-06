// Soundness tests for existential TParam handling and read-only
// compatibilityProbe in primitive-inhabitance queries (#982 follow-up).

// 1. Generic structural shapes that CAN be inhabited by a primitive for some
// instantiation of T must be treated as primitive-admitting across `object`,
// `in`, `typeof`, truthiness, spread, and equality overlap/narrowing.

function genericLenToObject<T>(x: { readonly length: T }): object {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function genericLenIn<T>(x: { readonly length: T }): boolean {
  // @skjs-expect-error The right-hand side of an 'in' expression must be an object
  return "other" in x;
}

// `typeof x === "string"` stays silent and narrows to `string`, NOT `never`.
function genericLenTypeof<T>(x: { readonly length: T }): never | undefined {
  if (typeof x === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
  return undefined;
}

// Falsy branch keeps `x` reachable (`""`), NOT `never`.
function genericLenFalsy<T>(x: { readonly length: T }): void {
  // @skjs-expect-error A condition is expected to be of type boolean or a type with a single falsy value
  if (x) {
  } else {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = x;
  }
}

// Spread marks `length` optional since `{ ..."" }` omits `length`.
function genericLenSpread<T>(x: { readonly length: T }): { length: T } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return { ...x };
}

// Contravariant TParam: `T = never` satisfies `T extends string` and
// `never <: number | undefined`, so `42` can inhabit the shape.
function genericContraToObject<T extends string>(x: {
  toFixed(d?: T): string;
}): object {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Covariant union-constrained TParam: `T = string` lets `42` inhabit the shape.
function genericReturnUnionToObject<T extends string | number>(x: {
  toFixed(d?: number): T;
}): object {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Invariant TParam inside mutable array: `T = string` lets `"a,b"` inhabit the shape.
function genericInvariantArrToObject<T>(x: {
  split(sep: string): T[];
}): object {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Equality overlap & narrowing: `x === "hi"` overlaps and narrows `x` to `"hi"`.
function genericEqLiteral<T>(x: { readonly length: T }): string {
  if (x === "hi") {
    return x;
  }
  return "";
}

function genericEqUnionLiteral<T>(x: { readonly length: T } | null): string {
  if (x === "hi") {
    return x;
  }
  return "";
}

// 2. Overlap & inference with generic shape: probing primitive inhabitance runs
// on a detached `compatibilityProbe()` without polluting live inference.
function testOverlapWithGenericLenBox<T>(b: { readonly length: T }, v: T): T {
  const _eq: boolean = b === "hi";
  return v;
}

function testOverlapDoesNotPolluteCallInference(): string {
  return testOverlapWithGenericLenBox({ length: "hello" }, "hello");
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
