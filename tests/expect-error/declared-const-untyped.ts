// Ambient constants declared without a type annotation or initializer
// (`declare const X;`). Currently SKJS gives value uses an unconstrained TVar
// (unsoundly unifying with any type, including `never`) and rejects `typeof X`
// in type annotations outside function bodies with "Cannot find name".

declare const A;
declare const B;

// Reading into concrete types or `never`: currently unsoundly accepted because
// value lookup allocates an unconstrained TVar (FromUntypedVar).
function readIntoNumber(): number {
  // FIXME: should be rejected (opaque ambient constant is not assignable to number)
  return A;
}

function readIntoString(): string {
  // FIXME: should be rejected (opaque ambient constant is not assignable to string)
  return A;
}

function readIntoEmptyObject(): {} {
  // FIXME: should be rejected (opaque ambient constant may be null/undefined)
  return A;
}

function readIntoNever(): never {
  // FIXME: should be rejected (opaque ambient constant is not assignable to never)
  return A;
}

// Reading into `unknown` is always sound.
function readAsUnknown(): unknown {
  return A;
}

// `typeof A` in type alias, function signature, class field, and generic arg.
// FIXME: should resolve to A's opaque symbolic type
// @skjs-expect-error Cannot find name 'A'
type TypeOfA = typeof A;

// FIXME: should resolve to A's opaque symbolic type
// @skjs-expect-error Cannot find name 'A'
function idA(x: typeof A): typeof A {
  return x;
}

// FIXME: should resolve to A's opaque symbolic type
// @skjs-expect-error Cannot find name 'A'
function fromNever(n: never): typeof A {
  return n;
}

// FIXME: should resolve to A's opaque symbolic type
// @skjs-expect-error Cannot find name 'A'
function assignSelf(): typeof A {
  return A;
}

function assignWrongConcrete(): void {
  // FIXME: should reject assigning number to typeof A
  const x: typeof A = 1;
  const _x = x;
}

function assignDistinctAmbient(): void {
  // FIXME: should reject assigning B to typeof A (distinct symbolic types)
  const x: typeof A = B;
  const _x = x;
}

class Holder {
  // FIXME: should resolve to A's opaque symbolic type
  // @skjs-expect-error Cannot find name 'A'
  field: typeof A = A;
}

interface Box<T> {
  value: T;
}

// FIXME: should resolve typeof A in generic type argument
// @skjs-expect-error Cannot find name 'A'
function boxSame(): Box<typeof A> {
  return { value: A };
}

function boxWrongValue(): Box<number> {
  // FIXME: should reject assigning opaque A to number field
  return { value: A };
}

function boxWrongTarget(): void {
  // FIXME: should reject assigning number to Box<typeof A>
  const b: Box<typeof A> = { value: 1 };
  const _b = b;
}

function genericIdentity<T>(x: T): T {
  return x;
}

function passThroughGeneric(): void {
  const x: typeof A = genericIdentity(A);
  const _x = x;
}

// Operations on an unknown opaque value must be rejected.
function propAccessOnOpaque(): void {
  // @skjs-expect-error Cannot access a property on type 'unknown'
  const _p = A.foo;
}

function callOpaque(): void {
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type 'unknown' is not a function
  A();
}

function constructOpaque(): void {
  // @skjs-expect-error This expression is not constructable
  // @skjs-expect-error-line2 'unknown' is not an object
  new A();
}

function addOpaque(): void {
  // @skjs-expect-error Operator '+' cannot be applied to these types
  // @skjs-expect-error-line2 For an object of type: 'unknown'
  const _n = A + 1;
}

// Type narrowing with `typeof` works soundly on an opaque value.
function narrowOpaque(): number {
  if (typeof A === "number") {
    return A;
  }
  return 0;
}

// Declaration merging: `interface Merged` supplies the type namespace while
// `declare const Merged;` supplies the value namespace with an opaque type.
interface Merged {
  x: number;
}
declare const Merged;

function mergedTypeAndValue(): Merged {
  const m: Merged = { x: 1 };
  return m;
}

function mergedValueAsInterface(): Merged {
  // FIXME: should reject assigning opaque Merged value to interface Merged
  return Merged;
}

// FIXME: should resolve typeof Merged to Merged's opaque symbolic type
// @skjs-expect-error Cannot find name 'Merged'
function mergedTypeof(): typeof Merged {
  return Merged;
}

// Non-ambient `const` without an initializer must still error (TS1155).
// @ts-expect-error This declaration must have an initializer
const MissingInit;

// Annotated ambient `const` keeps its declared type.
declare const Ann: number;
function annotatedAmbient(): number {
  const x: typeof Ann = Ann;
  return x;
}
