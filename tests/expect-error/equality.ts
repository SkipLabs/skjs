// Strict comparison (===, !==) diagnostics: SKJS warns when the operands'
// value sets are provably disjoint (the comparison always has the same
// outcome). Reference types (objects, functions, promises) are never
// reported: a single value can inhabit both sides (width subtyping,
// never-returning functions, Promise<never>), even when tsc reports TS2367.

class Cat {
  meow: string = "";
}
class Dog {
  bark: string = "";
}
class Pet {
  name: string = "";
}
class Cat2 {
  meow: string = "";
}

// No warning for reference types, even unrelated classes (which, being
// nominal, share no instance; see class-nominal.ts): the overlap check stays
// conservative for objects.
function classDisjoint(x: Cat, y: Dog): boolean {
  return x === y;
}

// One value can be both shapes when the shapes are structural.
interface CatShape {
  meow: string;
}
interface DogShape {
  bark: string;
}

function classCounterExample(): boolean {
  const v = { meow: "", bark: "" };
  const x: CatShape = v;
  const y: DogShape = v;
  return x === y;
}

function classUnionOverlap(x: Cat | Pet, y: Dog | Pet): boolean {
  return x === y;
}

function sameShapeClasses(x: Cat, y: Cat2): boolean {
  return x === y;
}

function primDisjoint(x: number, y: string): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

function litDisjoint(x: 0 | 1, y: 2 | 3): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

function litOverlap(x: 0 | 1, y: 1 | 2): boolean {
  return x === y;
}

function strLitDisjoint(x: "a", y: "b"): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

function boolLitDisjoint(x: true, y: false): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

// No warning: both can be `{ a: 0, b: "" }`. tsc reports TS2367 here, but
// the claim "always false" would be wrong.
function objDisjoint(x: { a: number }, y: { b: string }): boolean {
  return x === y;
}

function objCounterExample(): boolean {
  const v = { a: 0, b: "" };
  const x: { a: number } = v;
  const y: { b: string } = v;
  return x === y;
}

// No warning: one value can satisfy both all-optional (weak) types
function weakObjects(x: { a?: number }, y: { b?: string }): boolean {
  return x === y;
}

function weakVsRequiredDisjoint(x: { a?: number }, y: { b: string }): boolean {
  return x === y;
}

// No value satisfies both (a shared field with disjoint types), but object
// comparisons are exempt for simplicity; tsc reports TS2367
function weakSharedConflict(x: { a?: number }, y: { a: string }): boolean {
  return x === y;
}

// null and undefined overlap nothing but themselves: a null check on an
// operand that can never be null is dead code. tsc does not report these.
function numVsNull(x: number, y: null): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

function undefVsNull(x: undefined, y: null): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

function nullCheckOnNonNullable(x: number | undefined): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === null;
}

function definedCheckOnNonOptional(x: number): boolean {
  // @skjs-expect-warning This comparison is always true because the operand types do not overlap
  return x !== undefined;
}

// Inside a union, a null/undefined branch only overlaps the same kind
function nullInUnionVsString(x: number | null, y: string): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

function unitsInUnionsDisjoint(
  x: number | null,
  y: string | undefined,
): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

function nullBranchesOverlap(x: number | null, y: string | null): boolean {
  return x === y;
}

function unionVsWholeNull(x: number | undefined, y: null): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

// No warning: both can be `(): never => { throw ... }`. tsc reports TS2367.
function funDisjoint(f: () => number, g: () => string): boolean {
  return f === g;
}

function funCounterExample(): boolean {
  const h = (): never => {
    throw new Error("unreachable");
  };
  const f: () => number = h;
  const g: () => string = h;
  return f === g;
}

// #768: incomparable signatures are not disjoint — one function can inhabit
// both via parameter contravariance, so the === branch is reachable and must
// not narrow to never.
function tfunInterIncomparable(
  k: (s: string) => void,
  g: (n: number) => void,
): void {
  if (k === g) {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const z: never = k;
  }
}

function tfunInterIncomparableCall(): void {
  const h = (x: unknown): void => {};
  tfunInterIncomparable(h, h);
}

// No warning: both can be valid `Promise<never>` values. tsc reports TS2367.
function promiseDisjoint(p: Promise<number>, q: Promise<string>): boolean {
  return p === q;
}

function promiseCounterExample(p0: Promise<never>): boolean {
  const p: Promise<number> = p0;
  const q: Promise<string> = p0;
  return p === q;
}

// A promise is an object; promise-vs-object comparisons are not reported
function promiseVsObject(p: Promise<number>, o: { a: number }): boolean {
  return p === o;
}

function promiseVsNumber(p: Promise<number>, n: number): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return p === n;
}

// A primitive overlaps an object type only through its boxed class
function primVsDisjointObject(x: number, y: { a: string }): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

function primVsBoxedShape(
  x: number,
  y: { toFixed(digits?: number): string },
): boolean {
  return x === y;
}

// No warning: a tuple value is an array at runtime
function tupleVsArray(t: [number], a: number[]): boolean {
  return t === a;
}

function bareTypeParam<T>(x: T, y: number): boolean {
  return x === y;
}

function constrainedTypeParam<T extends string>(x: T, y: number): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return x === y;
}

function unknownOperand(x: unknown, y: number): boolean {
  return x === y;
}

// 1e3 and 1000 normalize to the same numeric literal, so this is always true.
function numericNotation(x: 1e3, y: 1000): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return x === y;
}

// `object` excludes primitives (#674), so `number` and `object` do not overlap.
function numberVsObjectKeyword(n: number, o: object): boolean {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  return n === o;
}

function strictInequalityDisjoint(x: 0, y: 1): boolean {
  // @skjs-expect-warning This comparison is always true because the operand types do not overlap
  return x !== y;
}

// Comparisons between identical singleton types always evaluate to the same
// result; TypeScript does not report these
function alwaysTrueUndefined(x: undefined, y: undefined): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return x === y;
}

function alwaysTrueNull(x: null, y: null): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return x === y;
}

function alwaysTrueString(x: "a", y: "a"): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return x === y;
}

function alwaysTrueNumber(x: 0, y: 0): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return x === y;
}

function alwaysTrueTrue(x: true, y: true): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return x === y;
}

function alwaysFalseInequality(x: "a", y: "a"): boolean {
  // @skjs-expect-warning This comparison is always false because the operands always hold the same single value
  return x !== y;
}

// Re-checking a narrowed discriminant against a literal is idiomatic and
// exempt from the always-true warning
function exhaustiveNarrowedCheck(x: "a" | "b"): string {
  if (x === "a") {
    return "first";
  } else if (x === "b") {
    return "second";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// Signed literals are exempt like unsigned ones
function negativeLiteralRecheck(x: 1 | -1): string {
  if (x === 1) {
    return "pos";
  } else if (x === -1) {
    return "neg";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// Default behavior (`exemptConstantRechecks` off): the literal exemption is
// syntactic, so re-checking against a hoisted constant or enum member warns.
// The opt-in flag-on behavior (`exemptConstantRechecks: true`) is tested in
// tests/projects/exempt-constant-rechecks/.
const B = "b";
function namedConstantRecheck(x: "a" | "b"): string {
  if (x === "a") {
    return "first";
    // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  } else if (x === B) {
    return "second";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// Re-checking a narrowed discriminant against a local literal-initialized const
function localNamedConstantRecheck(x: "a" | "b"): string {
  const b = "b";
  if (x === "a") {
    return "first";
    // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  } else if (x === b) {
    return "second";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// Re-checking a narrowed discriminant field against a hoisted constant
type TaggedAB = { kind: "a"; n: number } | { kind: "b"; s: string };
function fieldNamedConstantRecheck(x: TaggedAB): string {
  if (x.kind === "a") {
    return "first";
    // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  } else if (x.kind === B) {
    return "second";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// Re-checking a narrowed enum discriminant against an enum member
enum Color {
  Red = "red",
  Blue = "blue",
}

function enumMemberRecheck(x: Color): string {
  if (x === Color.Red) {
    return "red";
    // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  } else if (x === Color.Blue) {
    return "blue";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// Re-checking against a bracket-indexed enum member (`Color["Blue"]`)
function enumBracketMemberRecheck(x: Color): string {
  if (x === Color.Red) {
    return "red";
    // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  } else if (x === Color["Blue"]) {
    return "blue";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// Symmetric operand order: constant on the left, narrowed discriminant on the right
function namedConstantOnLeftRecheck(x: "a" | "b"): string {
  if (x === "a") {
    return "first";
    // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  } else if (B === x) {
    return "second";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// Comparing two literal-initialized constants is still always true and must warn
const A1 = "a";
const A2 = "a";
function twoTopLevelConstants(): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return A1 === A2;
}

function twoLocalConstants(): boolean {
  const x = 1;
  const y = 1;
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return x === y;
}

function twoEnumMembersSameValue(): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return Color.Red === Color.Red;
}

// Comparing a non-narrowed singleton parameter against a hoisted constant or
// enum member must still warn (unlike a narrowed discriminant re-check)
function singletonParamVsNamedConstant(x: "b"): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return x === B;
}

function singletonParamVsEnumMember(x: Color.Blue): boolean {
  // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  return x === Color.Blue;
}

// Comparing a constant against an inline literal still exempts the literal
// (not a bug if someone writes a literal comparison; keep explicit coverage)
function topLevelConstVsLiteral(): boolean {
  return B === "b";
}

// Comparing a mutable `let` initialized to a literal is NOT a constant alias
function narrowedVsMutableLet(x: "a" | "b"): string {
  let b: "b" = "b" as const;
  if (x === "a") {
    return "first";
    // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  } else if (x === b) {
    return "second";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// Comparing a const initialized from a non-literal expression (even if typed
// as a singleton) is NOT a literal-constant alias
function getB(): "b" {
  return "b";
}
function narrowedVsNonLiteralConst(x: "a" | "b"): string {
  const b = getB();
  if (x === "a") {
    return "first";
    // @skjs-expect-warning This comparison is always true because the operands always hold the same single value
  } else if (x === b) {
    return "second";
  }
  // @skjs-expect-error Unreachable code detected
  return "";
}

// The literal operand itself is exempt from the always-true warning
function singletonVsOwnLiteral(x: "a"): boolean {
  return x === "a";
}

function singletonVsWider(x: "a", y: string): boolean {
  return x === y;
}

function sameUnionNotSingleton(x: "a" | 0, y: "a" | 0): boolean {
  return x === y;
}

// Fresh-allocation comparisons (#680): comparing against a freshly allocated
// object, array, closure, or `new` expression is always false for `===` and
// always true for `!==`.
class FreshBox {
  x: number = 1;
}

class FreshCtor {
  x: number;
  constructor(x: number) {
    this.x = x;
  }
}

function freshObjectLiteral(x: { a: number }, y: object): boolean {
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const a = x === { a: 1 };
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const b = y === {};
  // @skjs-expect-warning This comparison is always true because a newly created object is never equal to any other value
  const c = { a: 1 } !== x;
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const d = {} === {};
  return a && b && c && d;
}

function freshArrayLiteral(xs: number[], ys: readonly [1, 2]): boolean {
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const a = xs === [];
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const b = xs === [1, 2];
  // @skjs-expect-warning This comparison is always true because a newly created object is never equal to any other value
  const c = [] !== xs;
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const d = [] === [];
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const e = ys === ([1, 2] as readonly [1, 2]);
  return a && b && c && d && e;
}

function freshClosure(f: () => void, af: () => Promise<void>): boolean {
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const a = f === (() => {});
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const b = af === (async () => {});
  // @skjs-expect-warning This comparison is always true because a newly created object is never equal to any other value
  const c = (() => {}) !== f;
  return a && b && c;
}

function freshNewInstance(f: FreshBox, b: FreshCtor): boolean {
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const r1 = f === new FreshBox();
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const r2 = b === new FreshCtor(1);
  // LHS `new FreshBox() !== f` stays silent: `new` on the LHS runs the
  // constructor before `f` is read, so in general `new C() === x` can be true
  // when `C`'s constructor publishes `this`.
  const r3 = new FreshBox() !== f;
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const r4 = new FreshBox() === new FreshBox();
  return r1 && r2 && r3 && r4;
}

function freshVsUnknownOrGeneric<T>(u: unknown, t: T): boolean {
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const a = u === {};
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const b = u === [];
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const c = u === (() => {});
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const d = u === new FreshBox();
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const e = t === {};
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const f = t === new FreshBox();
  return a && b && c && d && e && f;
}

function freshThroughWrappers(
  o: { a: number },
  ro: { readonly a: number },
  f: FreshBox,
): boolean {
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const a = o === ({ a: 1 } as { a: number });
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const b = o === ({ a: 1 } satisfies { a: number });
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const c = ({ a: 1 } as const) === ro;
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const d = f === (new FreshBox() as FreshBox);
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const e = f === (new FreshBox() satisfies FreshBox);
  return a && b && c && d && e;
}

function freshConditionalBothBranches(c: boolean, x: { a: number }): boolean {
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  return x === (c ? { a: 1 } : { a: 2 });
}

function freshVsDisjointPrim(n: number): boolean {
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const a = n === { a: 1 };
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const b = n === [];
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const c = n === new FreshBox();
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  const d = n === ({} as unknown);
  return a && b && c && d;
}

function freshVsVoid(v: void): boolean {
  // @skjs-expect-warning An expression of type 'void' cannot be used here
  return v === {};
}

declare class AmbientFreshBox {
  x: number;
  constructor();
}

class ConcreteSubOfAmbient extends AmbientFreshBox {
  y: number = 2;
  constructor() {
    super();
  }
}

class EscapingCtor {
  x: number = 1;
  constructor(box: { c: EscapingCtor | null }) {
    // @skjs-expect-error Cannot use 'this' as a standalone value during construction of class 'EscapingCtor'; leaking 'this' before subclass initialization completes is unsound
    box.c = this;
  }
}

class CallbackEscapingCtor {
  x: number = 1;
  constructor(register: (self: CallbackEscapingCtor) => void) {
    // @skjs-expect-error Cannot use 'this' as a standalone value during construction of class 'CallbackEscapingCtor'; leaking 'this' before subclass initialization completes is unsound
    register(this);
  }
}

// LHS `new C(...)` stays silent because evaluating the LHS runs `C`'s
// constructor before the RHS is read, so `C` can publish `this` into a
// location read by the RHS (making `new EscapingCtor(box) === box.c` evaluate
// to `true` at runtime). A concrete subclass of an ambient class also stays
// silent because `super()` can return an existing instance.
function freshNewOnLhsCanEscape(box: { c: EscapingCtor | null }): boolean {
  const a = new EscapingCtor(box) === box.c;
  const b = new EscapingCtor(box) !== box.c;
  let saved: CallbackEscapingCtor | null = null;
  const reg = (self: CallbackEscapingCtor): void => {
    saved = self;
  };
  const c = new CallbackEscapingCtor(reg) === saved;
  return a && b && c;
}

function freshNewOnRhsEvaluatesLhsFirst(box: {
  c: EscapingCtor | null;
}): boolean {
  // Evaluating the LHS (`box.c`) completes before `new EscapingCtor(box)`
  // allocates the new instance, so the old `box.c` cannot equal the new `this`.
  // @skjs-expect-warning This comparison is always false because a newly created object is never equal to any other value
  return box.c === new EscapingCtor(box);
}

function freshNewSubclassOfAmbient(subAmb: ConcreteSubOfAmbient): boolean {
  return subAmb === new ConcreteSubOfAmbient();
}

function notFreshNoWarning(
  x: { a: number },
  y: { a: number },
  f: FreshBox,
  amb: AmbientFreshBox,
  ctor: new () => FreshBox,
  s: string,
  n: number,
  c: boolean,
): boolean {
  const a = x === y;
  const b = f === new ctor();
  const m = amb === new AmbientFreshBox();
  const d = s === `${n}`;
  const e = x === (c ? { a: 1 } : y);
  return a && b && m && d && e;
}
