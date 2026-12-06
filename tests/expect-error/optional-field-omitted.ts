// Omitting an optional field is rejected by design: skjs is intentionally
// stricter than tsc here (see tests/expect-error/objects.ts). A source value
// whose type lacks the optional field can still carry an excess property of
// that name with an unrelated type (width subtyping), so viewing it through the
// optional field would read that value at the wrong type. So a sub without the
// optional field (and no covering index) does not satisfy a super that declares
// it. tsc accepts all of these; skjs soundly rejects them.
interface Foo {
  readonly a: number;
  b?: string;
}

// @skjs-expect-error This class incorrectly implements 'Foo'
class ImplementsOmitting implements Foo {
  readonly a: number = 1;
}

function viaStructuralValue(x: { readonly a: number }): Foo {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function viaInstance(): Foo {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new ImplementsOmitting();
}

// ============================================================================
// #741: Freshly constructed instances (`new C()`) of fully-known classes
// ============================================================================

interface FooReadonly {
  readonly a: number;
  readonly b?: string;
}

const optSym: unique symbol = Symbol("optSym");

type FooReadonlySymbol = {
  readonly a: number;
  readonly [optSym]?: string;
};

class KnownClass {
  readonly a: number = 1;
}

class KnownChild extends KnownClass {
  readonly c: boolean = true;
}

abstract class KnownAbstractBase {
  readonly a: number = 1;
}

class KnownFromAbstract extends KnownAbstractBase {
  readonly c: boolean = true;
}

class GenericKnown<T> {
  readonly a: T;
  constructor(a: T) {
    this.a = a;
  }
}

// --- Positive cases: fresh `new C()` of a fully-known class ---

// Readonly omitted optional field: provably absent on exact `new KnownClass()`.
function freshKnownToReadonlyOpt(): FooReadonly {
  return new KnownClass();
}

function freshKnownChildToReadonlyOpt(): FooReadonly {
  return new KnownChild();
}

function freshKnownFromAbstractToReadonlyOpt(): FooReadonly {
  return new KnownFromAbstract();
}

function freshGenericKnownToReadonlyOpt(): FooReadonly {
  return new GenericKnown(1);
}

// Readonly omitted optional symbol field: provably absent on exact `new KnownClass()`.
function freshKnownToReadonlyOptSymbol(): FooReadonlySymbol {
  return new KnownClass();
}

// Fresh `new KnownClass()` satisfies Closed<KnownClass> and readonly-index
// supertypes when all fields match.
function freshKnownToClosed(): Closed<KnownClass> {
  const c: Closed<KnownClass> = new KnownClass();
  return c;
}

function freshKnownToReadonlyIndex(): { readonly [k: string]: number } {
  return new KnownClass();
}

// Fresh `new KnownClass()` is still assignable to open `KnownClass`.
function freshKnownToOpenClass(): KnownClass {
  return new KnownClass();
}

// --- Negative cases: mutable omitted optional fields & mutable index ---

// Mutable omitted optional field MUST stay rejected even on fresh `new KnownClass()`:
// external code could write `f.b = "hi"` through `Foo`.
function freshKnownToMutableOpt(): Foo {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new KnownClass();
}

function freshKnownToMutableIndex(): { [k: string]: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new KnownClass();
}

// --- Soundness boundary: open class types and `implements` MUST stay open ---
// TypeScript classes are open to subclassing (`extends`). A variable typed as
// `KnownClass` may hold a subclass adding `readonly b: number = 123`, so
// treating general `KnownClass` (or `implements FooReadonly`) as closed would
// let `b: number` be read as `string | undefined` at runtime!

class SubAddsIncompatibleB extends KnownClass {
  readonly b: number = 123;
}

function openClassParamToReadonlyOpt(x: KnownClass): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function subclassWitness(): FooReadonly {
  const b: KnownClass = new SubAddsIncompatibleB();
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return b;
}

function openClassToClosed(x: KnownClass): Closed<KnownClass> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// `implements` checks the class's instance type (open to subclasses), so
// omitting even a readonly optional field stays rejected.
// @skjs-expect-error This class incorrectly implements 'FooReadonly'
class ImplementsReadonlyOmitting implements FooReadonly {
  readonly a: number = 1;
}

// `in` narrowing on an open class parameter must NOT treat unknown keys as
// provably absent (`x` could be `SubAddsIncompatibleB`).
function inOnOpenClassStaysOpen(x: KnownClass): void {
  if ("b" in x) {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const impossible: never = x;
  }
}

// --- Soundness boundary: ambient classes and ambient bases stay open ---

declare class AmbientBase {
  readonly a: number;
}

class ExtendsAmbient extends AmbientBase {
  readonly c: boolean = true;
}

declare namespace AmbientNs {
  class NestedAmbient {
    readonly a: number;
  }
}

class ExtendsNestedAmbient extends AmbientNs.NestedAmbient {
  readonly c: boolean = true;
}

function freshAmbientToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new AmbientBase();
}

function freshExtendsAmbientToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new ExtendsAmbient();
}

function freshExtendsNestedAmbientToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new ExtendsNestedAmbient();
}

// --- Soundness boundary: classes with declared index signatures stay open ---

class WithStringIndex {
  readonly a: number = 1;
  readonly [k: string]: number;
}

class WithNumberIndex {
  readonly a: number = 1;
  readonly [k: number]: number;
}

function freshWithStringIndexToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new WithStringIndex();
}

function freshWithNumberIndexToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new WithNumberIndex();
}

// --- Private fields: must not leak through readonly index or optional fields ---

class WithPrivateField {
  readonly a: number = 1;
  private secret: number = 42;
}

function freshWithPrivateToReadonlyOptOtherKey(): FooReadonly {
  return new WithPrivateField();
}

function freshWithPrivateToSameNameOpt(): {
  readonly a: number;
  readonly secret?: string;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new WithPrivateField();
}

function freshWithPrivateToReadonlyIndex(): { readonly [k: string]: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line4 Field 'secret' has incompatible accessibility with the target type
  return new WithPrivateField();
}

function closedWithPrivateToReadonlyIndex(x: Closed<WithPrivateField>): {
  readonly [k: string]: number;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line4 Field 'secret' has incompatible accessibility with the target type
  return x;
}

// ============================================================================
// #741 follow-ups: mutable binding widening & additional edge cases
// ============================================================================

// --- Unannotated mutable `let` bindings initialized with `new C()` ---
// Unannotated mutable `let`/`var` bindings widen a fresh `new C()` back to open
// `C` (mirroring literal widening on `let`), so reassigning a subclass succeeds
// while keeping `let x` open for soundness.

function mutableLetReassignSubclass(cond: boolean): KnownClass {
  let x = new KnownClass();
  if (cond) {
    x = new KnownChild();
  }
  return x;
}

function mutableLetTernaryReassignSubclass(cond: boolean): KnownClass {
  let x = cond ? new KnownClass() : new KnownClass();
  x = new KnownChild();
  return x;
}

function mutableLetFromConstReassignSubclass(): KnownClass {
  const c = new KnownClass();
  let x = c;
  x = new KnownChild();
  return x;
}

class GenericKnownChild<T> extends GenericKnown<T> {
  readonly extra: string = "hi";
}

function mutableLetGenericReassignSubclass(): GenericKnown<number> {
  let x = new GenericKnown<number>(1);
  x = new GenericKnownChild<number>(2);
  return x;
}

function mutableLetWidensToOpenRejectsReadonlyOpt(): FooReadonly {
  let x = new KnownClass();
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Preserved closedness: `const`, annotated `let`, assignment, call argument,
// and mutable `let` initialized from an explicit `Closed<...>` type.
function constFreshStaysClosed(): FooReadonly {
  const x = new KnownClass();
  return x;
}

function annotatedLetFreshStaysClosed(): FooReadonly {
  let x: FooReadonly = new KnownClass();
  return x;
}

function assignedFreshStaysClosed(): FooReadonly {
  let x: FooReadonly = { a: 0 };
  x = new KnownClass();
  return x;
}

function takeFooReadonly(x: FooReadonly): number {
  return x.a;
}

function callArgFreshStaysClosed(): number {
  return takeFooReadonly(new KnownClass());
}

function mutableLetFromExplicitClosedStaysClosed(
  c: Closed<KnownClass>,
): FooReadonly {
  let x = c;
  return x;
}

// --- Additional #741 edge cases ---

class WithSymbolIndex {
  readonly a: number = 1;
  readonly [s: symbol]: number;
}

function freshWithSymbolIndexToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new WithSymbolIndex();
}

class SubOfIndexed extends WithStringIndex {
  readonly extra: number = 2;
}

function freshSubOfIndexedToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new SubOfIndexed();
}

declare abstract class AmbientAbstractBase {
  readonly a: number;
}

class ExtendsAmbientAbstract extends AmbientAbstractBase {
  readonly c: boolean = true;
}

function freshExtendsAmbientAbstractToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new ExtendsAmbientAbstract();
}

interface AmbientLikeIface {
  readonly a: number;
}

class KnownImplementsIface implements AmbientLikeIface {
  readonly a: number = 1;
}

function freshKnownImplementsIfaceToReadonlyOpt(): FooReadonly {
  return new KnownImplementsIface();
}

class SubOfPrivate extends WithPrivateField {
  readonly c: number = 3;
}

function freshSubOfPrivateToReadonlyIndex(): { readonly [k: string]: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line4 Field 'secret' has incompatible accessibility with the target type
  return new SubOfPrivate();
}

class WithPrivateMethod {
  readonly a: number = 1;
  private secretMethod(): number {
    return 1;
  }
}

function freshWithPrivateMethodToReadonlyIndex(): {
  readonly [k: string]: unknown;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line4 Field 'secretMethod' has incompatible accessibility with the target type
  return new WithPrivateMethod();
}

class WithPrivateSymMethod {
  readonly a: number = 1;
  private [optSym](): number {
    return 1;
  }
}

function freshWithPrivateSymMethodToReadonlySymbolIndex(): {
  readonly [s: symbol]: unknown;
} {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new WithPrivateSymMethod();
}

function closedTypeofFreshIsIdempotent(): Closed<KnownClass> {
  const x = new KnownClass();
  const y: Closed<typeof x> = x;
  return y;
}

function objectAssignFreshKnown(target: { a: number; b: string }): void {
  Object.assign(target, new KnownClass());
}

function objectAssignFreshWithPrivateRejected(target: {
  a: number;
  b: string;
}): void {
  // @skjs-expect-error This function is marked unsound in SKJS: Object.assign mutates target in place (ignoring readonly, existing field types, and open-source excess properties)
  Object.assign(target, new WithPrivateField());
}
