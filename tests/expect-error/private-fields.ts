// Tests for private class field access enforcement.
// `protected` is silently accepted but treated as `public` — SKJS does
// not enforce subclass-only visibility.

class WithPrivate {
  private px: number = 1;

  inSameClass(): number {
    return this.px;
  }
}

class TwoInstancesOfSameClass {
  private px: number = 0;

  copyFrom(other: TwoInstancesOfSameClass): number {
    return other.px;
  }
}

// `protected` accepted but not enforced; reachable like `public`.
class WithProtectedTreatedAsPublic {
  protected pp: number = 2;
}

function readProtectedFromOutside(c: WithProtectedTreatedAsPublic): number {
  return c.pp;
}

function readPrivateFromOutside(c: WithPrivate): number {
  // @skjs-expect-error Property 'px' is private and only accessible within class 'WithPrivate'
  return c.px;
}

class WithParentPrivate extends WithPrivate {
  readParentPrivate(): number {
    // @skjs-expect-error Property 'px' is private and only accessible within class 'WithPrivate'
    return this.px;
  }
}

class WriteToPrivate {
  private px: number = 0;
  bumpSelf(): void {
    this.px = this.px + 1;
  }
}

function writeToPrivateFromOutside(c: WriteToPrivate): void {
  // @skjs-expect-error Property 'px' is private and only accessible within class 'WriteToPrivate'
  c.px = 5;
}

class WithPrivateMethod {
  private helper(): number {
    return 42;
  }

  exposed(): number {
    return this.helper();
  }
}

function callPrivateMethodFromOutside(w: WithPrivateMethod): number {
  // @skjs-expect-error Property 'helper' is private and only accessible within class 'WithPrivateMethod'
  return w.helper();
}

class PublicParent {
  x: number = 1;
}

// @skjs-expect-error This class incorrectly extends its base class
class NarrowsToPrivate extends PublicParent {
  private x: number = 2;
}

class PrivateParent {
  private y: number = 1;
}

// @skjs-expect-error This class incorrectly extends its base class
class WidensToPublic extends PrivateParent {
  y: number = 2;
}

// SKJS rejects redeclaring a parent's private field in a subclass even
// when both keep the same access modifier. TypeScript permits this
// (treats them as separate nominal slots) but at runtime the field is
// a single JS property and the later definition silently overwrites
// the earlier one — unsound when types differ, fragile-base-class even
// when they don't. We stay strict.
class PrivateParentZ {
  private z: number = 1;
}

// @skjs-expect-error This class incorrectly extends its base class
class PrivateChildZ extends PrivateParentZ {
  private z: number = 2;
}

class HasPrivateForInTest {
  private px?: number;
}

function inDoesNotLaunderPrivate(c: HasPrivateForInTest): void {
  if ("px" in c) {
    // @skjs-expect-error Property 'px' is private and only accessible within class 'HasPrivateForInTest'
    const _ = c.px;
  }
}

class UnionPrivateA {
  private z: number = 1;
}

class UnionPublicB {
  z: number = 2;
}

function readUnionPrivatePublic(o: UnionPrivateA | UnionPublicB): number {
  // @skjs-expect-error Property 'z' is private and only accessible within class 'UnionPrivateA'
  return o.z;
}

class UnionPrivateC {
  private w: number = 1;
}

class UnionPrivateD {
  private w: number = 2;
}

function readUnionTwoPrivates(o: UnionPrivateC | UnionPrivateD): number {
  // @skjs-expect-error Property 'w' has incompatible private declarations across the union and is not accessible
  return o.w;
}

class StructLeak {
  private q: number = 1;
}

function structuralLaunder(c: StructLeak): { q: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return c;
}

function genericLaunder<T extends { q: number }>(t: T): number {
  return t.q;
}

function callGeneric(c: StructLeak): number {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return genericLaunder(c);
}

class HasPrivateForSpread {
  private spx: number = 1;
  pub: number = 2;
}

function spreadFromOutside(c: HasPrivateForSpread): {
  spx: number;
  pub: number;
} {
  // @skjs-expect-error Cannot spread an object with non-public field 'spx'
  return { ...c };
}

class SpreadFromInsideTest {
  private spx: number = 1;

  copy(): { spx: number } {
    // @skjs-expect-error Cannot spread an object with non-public field 'spx'
    return { ...this };
  }
}

class HasPrivateForDestruct {
  private dx: number = 1;

  inSame(): number {
    const { dx } = this;
    return dx;
  }
}

function destructureFromOutside(c: HasPrivateForDestruct): number {
  // @skjs-expect-error Property 'dx' is private and only accessible within class 'HasPrivateForDestruct'
  const { dx } = c;
  return dx;
}

// Positive test: symbol-keyed private method usable within the class.
// External-access negative case isn't asserted here because SKJS reports
// the symbol's internal xxhash id in the error, which isn't stable enough
// for an expect-error annotation.
const symKey: unique symbol = Symbol("symKey");
class WithPrivateSymbolMethod {
  private [symKey](): number {
    return 1;
  }

  inSame(): number {
    return this[symKey]();
  }
}

// ============================================================================
// Dynamic (non-literal) bracket access through an index signature on a class
// with private fields or methods (#420)
// ============================================================================

class PrivateStringIndex {
  [k: string]: number;
  private secret: number = 42;

  // Static methods do not add instance properties, so this class's instance
  // only has `[k: string]: number` and `private secret: number`.
  static readOther(c: PrivateStringIndex, k: string): number | undefined {
    return c[k];
  }

  static writeOther(c: PrivateStringIndex, k: string): void {
    c[k] = 2;
  }
}

class PrivateStringIndexSelf {
  [k: string]: unknown;
  private secret: number = 42;

  inSameRead(k: string): unknown {
    return this[k];
  }
}

// Non-literal string read/write checks checkFieldAccess for reachable private
// fields on PrivateStringIndex.
function dynamicStringReadPrivate(
  c: PrivateStringIndex,
  k: string,
): number | undefined {
  // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndex'
  return c[k];
}

function dynamicStringWritePrivate(c: PrivateStringIndex, k: string): void {
  // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndex'
  c[k] = 999;
}

function forInReadPrivate(c: PrivateStringIndex): number {
  let acc = 0;
  for (const k in c) {
    // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndex'
    const v = c[k]!;
    acc += v;
  }
  return acc;
}

class PrivateStringIndexSub extends PrivateStringIndex {
  static readParentDynamic(
    c: PrivateStringIndexSub,
    k: string,
  ): number | undefined {
    // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndex'
    return c[k];
  }
}

class PrivateStringIndexSubWrite extends PrivateStringIndex {
  static writeParentDynamic(c: PrivateStringIndexSubWrite, k: string): void {
    // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndex'
    c[k] = 3;
  }
}

// Non-numeric private field cannot be hit by a number key — safe and allowed.
function dynamicNumberReadNonNumericPrivate(
  c: PrivateStringIndex,
  n: number,
): number | undefined {
  return c[n];
}

function dynamicNumberWriteNonNumericPrivate(
  c: PrivateStringIndex,
  n: number,
): void {
  c[n] = 10;
}

class PrivateNumberIndex {
  [k: number]: number;
  private 0: number = 7;

  inSameRead(n: number): number | undefined {
    return this[n];
  }

  inSameWrite(n: number): void {
    this[n] = 8;
  }
}

function dynamicNumberReadPrivate(
  c: PrivateNumberIndex,
  n: number,
): number | undefined {
  // @skjs-expect-error Property '0' is private and only accessible within class 'PrivateNumberIndex'
  return c[n];
}

function dynamicNumberWritePrivate(c: PrivateNumberIndex, n: number): void {
  // @skjs-expect-error Property '0' is private and only accessible within class 'PrivateNumberIndex'
  c[n] = 9;
}

class PrivateNonFiniteNumberIndex {
  [k: number]: number;
  private Infinity: number = 1;
}

function dynamicNumberReadNonFinitePrivate(
  c: PrivateNonFiniteNumberIndex,
  n: number,
): number | undefined {
  // @skjs-expect-error Property 'Infinity' is private and only accessible within class 'PrivateNonFiniteNumberIndex'
  return c[n];
}

class PrivateMethodWithIndex {
  [k: string]: unknown;
  private helper(): number {
    return 1;
  }

  inSameRead(k: string): unknown {
    return this[k];
  }
}

function dynamicStringReadPrivateMethod(
  c: PrivateMethodWithIndex,
  k: string,
): unknown {
  // @skjs-expect-error Property 'helper' is private and only accessible within class 'PrivateMethodWithIndex'
  return c[k];
}

const privIdxSym: unique symbol = Symbol("privIdxSym");
class PrivateSymbolIndex {
  [k: symbol]: unknown;
  private [privIdxSym](): number {
    return 5;
  }

  inSameRead(s: symbol): unknown {
    return this[s];
  }
}

function dynamicSymbolReadPrivate(c: PrivateSymbolIndex, s: symbol): unknown {
  // @skjs-expect-error Property '[typeof privIdxSym]' is private and only accessible within class 'PrivateSymbolIndex'
  return c[s];
}

// A private string field cannot be hit by a general symbol key — safe and allowed.
class PrivateStringFieldWithSymbolIndex {
  [k: symbol]: number;
  private secret: number = 1;
}

function dynamicSymbolReadWithOnlyStringPrivate(
  c: PrivateStringFieldWithSymbolIndex,
  s: symbol,
): number | undefined {
  return c[s];
}

// Union and intersection containing a class with a private field and index.
function dynamicStringReadUnionWithPrivate(
  c: PrivateStringIndex | { [k: string]: number },
  k: string,
): number | undefined {
  // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndex'
  return c[k];
}

function dynamicStringWriteUnionWithPrivate(
  c: PrivateStringIndex | { [k: string]: number },
  k: string,
): void {
  // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndex'
  c[k] = 12;
}

function dynamicStringReadIntersectionWithPrivate(
  c: PrivateStringIndex & { [k: string]: number },
  k: string,
): number | undefined {
  // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndex'
  return c[k];
}

class PrivateStringIndexA {
  [k: string]: number;
  private secret: number = 1;
}

class PrivateStringIndexB {
  [k: string]: number;
  private secret: number = 2;
}

function dynamicStringReadUnionTwoPrivates(
  c: PrivateStringIndexA | PrivateStringIndexB,
  k: string,
): number | undefined {
  // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndexA'
  // @skjs-expect-error Property 'secret' is private and only accessible within class 'PrivateStringIndexB'
  return c[k];
}
