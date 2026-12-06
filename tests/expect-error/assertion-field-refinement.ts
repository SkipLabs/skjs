// Pinning tests for field-refinement tracking in `evalAssertIs` and
// `evalTypePred` (`narrowedExistingField`).

interface User {
  readonly name: string;
}
declare function assertUser(x: unknown): asserts x is User;

// 1. Narrowing `unknown` -> `User` does not refine an existing field on `x`,
//    so returning `x` should not project it back to `{}`.
function getUser(x: unknown): User {
  assertUser(x);
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 2. Narrowing a nominal base class to a subclass adds subclass fields without
//    strengthening any existing field of `BaseNode`, so returning `x` should work.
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
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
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
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 4. Soundness: narrowing a `readonly` interface field via a type predicate
//    must STILL mark a transient field refinement, because a mutable alias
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

export {
  getUser,
  getSubNode,
  getBranchAAfterCall,
  exploitReadonlyAliasTypePred,
  readonlyAliasAssert,
};
