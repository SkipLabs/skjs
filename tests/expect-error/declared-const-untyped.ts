// Ambient constants declared without a type annotation or initializer
// (`declare const X;`) receive a purely symbolic opaque type in both value
// position and `typeof X` type position: compatible only with itself (plus
// `unknown` as supertype and `never` as subtype).

declare const A;
declare const B;

// Reading into concrete types or `never` is rejected.
function readIntoNumber(): number {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient constant "A" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  return A;
}

function readIntoString(): string {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient constant "A" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'string'
  return A;
}

function readIntoEmptyObject(): {} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient constant "A" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type '{}'
  return A;
}

function readIntoNever(): never {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient constant "A" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'never'
  return A;
}

// Reading into `unknown` is accepted.
function readAsUnknown(): unknown {
  return A;
}

// `typeof A` resolves to A's opaque symbolic type across type aliases,
// function signatures, class fields, and generic type arguments.
type TypeOfA = typeof A;

function idA(x: typeof A): typeof A {
  return x;
}

function fromNever(n: never): typeof A {
  return n;
}

function assignSelf(): typeof A {
  return A;
}

function assignAlias(): TypeOfA {
  return A;
}

function assignWrongConcrete(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '1'
  // @skjs-expect-error-line3 is not assignable to type 'ambient constant "A" without a type annotation'
  const x: typeof A = 1;
  const _x = x;
}

function assignDistinctAmbient(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type 'ambient constant "B" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'ambient constant "A" without a type annotation'
  const x: typeof A = B;
  const _x = x;
}

class Holder {
  field: typeof A = A;
}

interface Box<T> {
  value: T;
}

function boxSame(): Box<typeof A> {
  return { value: A };
}

function boxWrongValue(): Box<number> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient constant "A" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  return { value: A };
}

function boxWrongTarget(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '1'
  // @skjs-expect-error-line3 is not assignable to type 'ambient constant "A" without a type annotation'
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

// Operations on an unknown opaque value are rejected.
function propAccessOnOpaque(): void {
  // @skjs-expect-error Cannot access a property on type 'ambient constant "A" without a type annotation'
  const _p = A.foo;
}

function callOpaque(): void {
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type 'ambient constant "A" without a type annotation' is not a function
  A();
}

function constructOpaque(): void {
  // @skjs-expect-error This expression is not constructable
  // @skjs-expect-error-line2 'ambient constant "A" without a type annotation' is not an object
  new A();
}

function addOpaque(): void {
  // @skjs-expect-error Operator '+' cannot be applied to these types
  // @skjs-expect-error-line2 For an object of type: 'ambient constant "A" without a type annotation'
  const _n = A + 1;
}

// Type narrowing with `typeof` works soundly on a local holding an opaque value.
function narrowOpaque(): number {
  const v = A;
  if (typeof v === "number") {
    return v;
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
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient constant "Merged" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'Merged'
  return Merged;
}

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

// `typeof` on untyped ambient `let` / `var` in type position.
declare let UntypedLet;
declare var UntypedVar;

type TypeOfUntypedLet = typeof UntypedLet;
type TypeOfUntypedVar = typeof UntypedVar;

function rejectConcreteIntoAliasLet(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '1'
  // @skjs-expect-error-line3 is not assignable to type 'TypeOfUntypedLet'
  const x: TypeOfUntypedLet = 1;
  const _x = x;
}

function rejectAliasVarIntoAliasLet(v: TypeOfUntypedVar): TypeOfUntypedLet {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'TypeOfUntypedVar'
  // @skjs-expect-error-line3 is not assignable to type 'TypeOfUntypedLet'
  return v;
}
