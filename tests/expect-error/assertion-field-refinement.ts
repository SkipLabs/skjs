// Tests for field-refinement tracking in `evalAssertIs` and `evalTypePred`
// (`narrowedExistingField`).

interface User {
  readonly name: string;
}
declare function assertUser(x: unknown): asserts x is User;

// 1. Narrowing `unknown` -> `User` does not refine an existing field on `x`,
//    so returning `x` preserves `User`.
function getUser(x: unknown): User {
  assertUser(x);
  return x;
}

// 2. Narrowing a nominal base class to a subclass adds subclass fields without
//    strengthening any existing field of `BaseNode`, so returning `x` works.
class BaseNode {
  readonly kind: string = "base";
}
class SubNode extends BaseNode {
  readonly extra: number = 1;
}
function assertSubNode(x: BaseNode): asserts x is SubNode {
  if (!(x instanceof SubNode)) {
    throw new Error("not sub");
  }
}
function getSubNode(x: BaseNode): SubNode {
  assertSubNode(x);
  return x;
}

// 3. Selecting a discriminated-union branch is not a transient field
//    refinement, so a subsequent call must not widen `x` back to the union.
interface BranchA {
  readonly kind: "a";
  readonly a: number;
}
interface BranchB {
  readonly kind: "b";
  readonly b: string;
}
declare function assertBranchA(x: BranchA | BranchB): asserts x is BranchA;
declare function sideEffect(): void;

function getBranchAAfterCall(x: BranchA | BranchB): BranchA {
  assertBranchA(x);
  sideEffect();
  return x;
}

// 4. Soundness: narrowing a `readonly` interface field via a type predicate
//    marks a transient field refinement, because a mutable alias
//    (`MutableBox <: ReadonlyBox`) can mutate that field afterwards.
interface ReadonlyBox {
  readonly value: string | null;
}
interface MutableBox {
  value: string | null;
}
interface ReadyBox {
  readonly value: string;
}
declare function isReadyReadonly(b: ReadonlyBox): b is ReadyBox;
declare function assertReadyReadonly(b: ReadonlyBox): asserts b is ReadyBox;

function exploitReadonlyAliasTypePred(): string {
  const m: MutableBox = { value: "hi" };
  const r: ReadonlyBox = m;
  if (isReadyReadonly(r)) {
    m.value = null;
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return r.value;
  }
  return "";
}

// 5. Same alias-mutation soundness guard for `asserts` on `ReadonlyBox`
//    (already rejected today; must stay rejected).
function readonlyAliasAssert(): string {
  const m: MutableBox = { value: "hi" };
  const r: ReadonlyBox = m;
  assertReadyReadonly(r);
  m.value = null;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return r.value;
}

// 6. #869 follow-up: optional -> required, symbol fields, and index-signature
//    slots narrowed by a type predicate or assertion must also mark a
//    transient field refinement.
declare function hasPresentX(e: { x?: number }): e is { x: number };
declare function assertPresentX(e: { x?: number }): asserts e is { x: number };

function predOptionalToRequiredSurvivesCall(e: { x?: number }): number {
  if (hasPresentX(e)) {
    sideEffect();
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return e.x;
  }
  return 0;
}

function assertOptionalToRequiredSurvivesCall(e: { x?: number }): number {
  assertPresentX(e);
  sideEffect();
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return e.x;
}

declare const fieldSym: unique symbol;
declare function isSymOne(e: { [fieldSym]: number }): e is { [fieldSym]: 1 };
declare function assertSymOne(e: {
  [fieldSym]: number;
}): asserts e is { [fieldSym]: 1 };

function predSymbolFieldSurvivesAliasWrite(
  e: { [fieldSym]: number },
  f: { [fieldSym]: number },
): 1 {
  if (isSymOne(e)) {
    f[fieldSym] = 99;
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return e[fieldSym];
  }
  return 1;
}

function assertSymbolFieldSurvivesAliasWrite(
  e: { [fieldSym]: number },
  f: { [fieldSym]: number },
): 1 {
  assertSymOne(e);
  f[fieldSym] = 99;
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return e[fieldSym];
}

declare function hasIndexKeyA(e: {
  [k: string]: number;
}): e is { a: number; [k: string]: number };

function predIndexSlotSurvivesCall(e: { [k: string]: number }): number {
  if (hasIndexKeyA(e)) {
    sideEffect();
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return e.a;
  }
  return 0;
}

export {
  getUser,
  getSubNode,
  getBranchAAfterCall,
  exploitReadonlyAliasTypePred,
  readonlyAliasAssert,
  predOptionalToRequiredSurvivesCall,
  assertOptionalToRequiredSurvivesCall,
  predSymbolFieldSurvivesAliasWrite,
  assertSymbolFieldSurvivesAliasWrite,
  predIndexSlotSurvivesCall,
};
