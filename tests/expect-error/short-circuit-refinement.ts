// Short-circuit `&&` / `||` false-branch and true-branch refinement,
// unreachable boolean-literal sub-branches, De Morgan complements,
// compound guards, and short-circuit effect-epoch soundness (SkipLabs/skjs#707).

function mutateBox(o: { v: 1 | 2 | 3 }): boolean {
  const three: 3 = 3;
  o.v = three;
  return true;
}

function mutateBox4(o: { v: 1 | 2 | 3 | 4 }): boolean {
  const four: 4 = 4;
  o.v = four;
  return true;
}

function takesOneOrTwo(v: 1 | 2): boolean {
  return v === 1;
}

declare function isString(v: unknown): v is string;
declare function isNumber(v: unknown): v is number;
declare function assert(cond: boolean): asserts cond;

// --- Pure && / || false-branch, true-branch, De Morgan, and compound guards ---

function typeofOrFalseBranch(x: string | number | boolean): boolean {
  if (typeof x === "string" || typeof x === "number") {
    return false;
  } else {
    return x;
  }
}

function typeofAndFalseBranch(x: string | number | boolean): string | number {
  if (typeof x !== "string" && typeof x !== "number") {
    return "";
  } else {
    return x;
  }
}

function earlyReturnAndFalseBranch(x: 1 | 2 | 3): 1 | 2 {
  if (x !== 1 && x !== 2) return 1;
  return x;
}

function deMorganNegatedAnd(x: 1 | 2 | 3): 1 | 2 {
  if (!(x !== 1 && x !== 2)) {
    return x;
  }
  return 1;
}

function deMorganNegatedOr(x: string | number | boolean): boolean {
  if (!(typeof x === "string" || typeof x === "number")) {
    return x;
  }
  return false;
}

function chainedAndFalseBranch(x: 1 | 2 | 3 | 4): 1 | 2 | 3 {
  if (x !== 1 && x !== 2 && x !== 3) {
    return 1;
  } else {
    return x;
  }
}

function nestedMixedAndOrElse(x: 1 | 2 | 3, y: string | null): 1 | 2 {
  if (x !== 1 && (x !== 2 || y !== null)) {
    return 1;
  } else {
    return x;
  }
}

function nestedMixedOrAndThen(x: 1 | 2 | 3, y: string | null): 1 | 2 {
  if (x === 1 || (x === 2 && y !== null)) {
    return x;
  } else {
    return 1;
  }
}

function nullableOrEarlyReturn(x: string | null, y: string | null): string {
  if (x === null || y === null) return "";
  return x + y;
}

function nullableAndElse(x: string | null | undefined): null | undefined {
  if (x !== null && x !== undefined) {
    return null;
  } else {
    return x;
  }
}

type Shape =
  | { kind: "a"; a: string }
  | { kind: "b"; b: number }
  | { kind: "c"; c: boolean };

function discriminatedUnionAndFalseBranch(s: Shape): string | number {
  if (s.kind !== "a" && s.kind !== "b") {
    return "";
  } else {
    return s.kind === "a" ? s.a : s.b;
  }
}

function discriminatedUnionOrFalseBranch(s: Shape): boolean {
  if (s.kind === "a" || s.kind === "b") {
    return false;
  } else {
    return s.c;
  }
}

function whileAndFalseExit(x: 1 | 2 | 3): 1 | 2 {
  while (x !== 1 && x !== 2) {
    return 1;
  }
  return x;
}

function ternaryAndFalseBranch(x: 1 | 2 | 3): 1 | 2 {
  return x !== 1 && x !== 2 ? 1 : x;
}

function predicateAndFalseBranch(
  x: string | number | boolean,
): string | number {
  if (!isString(x) && !isNumber(x)) {
    return "";
  } else {
    return x;
  }
}

function exprShortCircuitOrAfterAnd(x: 1 | 2 | 3): boolean {
  return (x !== 1 && x !== 2) || takesOneOrTwo(x);
}

// --- Unreachable boolean-literal sub-branches in && / || ---

function andLiteralTrueElse(x: 1 | 2 | 3): 2 | 3 {
  if (x === 1 && true) {
    return 2;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
}

function literalTrueAndElse(x: 1 | 2 | 3): 2 | 3 {
  if (true && x === 1) {
    return 2;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
}

function orLiteralFalseThen(x: 1 | 2 | 3): 1 {
  if (x === 1 || false) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  } else {
    return 1;
  }
}

function literalFalseOrThen(x: 1 | 2 | 3): 1 {
  if (false || x === 1) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  } else {
    return 1;
  }
}

function ternaryAndLiteralTrueElse(x: 1 | 2): 2 {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x === 1 && true ? 2 : x;
}

function ternaryOrLiteralFalseThen(x: 1 | 2): 1 {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x === 1 || false ? x : 1;
}

function negatedAndLiteralTrue(x: 1 | 2): 2 {
  if (!(x === 1 && true)) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
  return 2;
}

function whileAndLiteralTrueExit(x: 1 | 2): 2 {
  while (x === 1 && true) {
    return 2;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function nestedLiteralFalseOrChain(x: 1 | 2): 1 {
  if (x === 1 || false || false) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
  return 1;
}

function nestedLiteralTrueAndChain(x: 1 | 2): 2 {
  if (x === 1 && true && true) {
    return 2;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
}

// --- Short-circuit effect-epoch scoping: RHS call does not run on short-circuit path ---

function orShortCircuitBeforeCall(o: { v: 1 | 2 | 3 }): 1 | 2 {
  if (o.v === 1 || (mutateBox(o) && o.v === 2)) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
  return 1;
}

function andShortCircuitBeforeCallElse(o: { v: 1 | 2 | 3 }): 1 | 2 {
  if (o.v !== 1 && (mutateBox(o) || o.v !== 2)) {
    return 1;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
}

function whileAndShortCircuitBeforeCall(o: { v: 1 | 2 | 3 }): 1 | 2 {
  while (o.v !== 1 && (mutateBox(o) || o.v !== 2)) {
    // loop
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v;
}

function ternaryOrShortCircuitBeforeCall(o: { v: 1 | 2 | 3 }): 1 | 2 {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v === 1 || (mutateBox(o) && o.v === 2) ? o.v : 1;
}

function ternaryAndShortCircuitBeforeCall(o: { v: 1 | 2 | 3 }): 1 | 2 {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v !== 1 && (mutateBox(o) || o.v !== 2) ? 1 : o.v;
}

function exprOrAfterAndWithRhsCall(o: { v: 1 | 2 | 3 }): boolean {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return (o.v !== 1 && (mutateBox(o) || o.v !== 2)) || takesOneOrTwo(o.v);
}

function exprAndAfterOrWithRhsCall(o: { v: 1 | 2 | 3 }): boolean {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  return (o.v === 1 || (mutateBox(o) && o.v === 2)) && takesOneOrTwo(o.v);
}

function nestedOrShortCircuitBeforeCall(o: { v: 1 | 2 | 3 | 4 }): 1 | 2 | 3 {
  if (o.v === 1 || o.v === 2 || (mutateBox4(o) && o.v === 3)) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
  return 1;
}

function bothSidesCallBeforeOwnRead(o: { v: 1 | 2 | 3 }): 1 | 2 {
  if ((mutateBox(o) && o.v === 1) || (mutateBox(o) && o.v === 2)) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
  return 1;
}

function capturedLocalOrShortCircuitBeforeCall(init: 1 | 2 | 3): 1 | 2 {
  let x: 1 | 2 | 3 = init;
  const three: 3 = 3;
  const mut = (): boolean => {
    x = three;
    return true;
  };
  if (x === 1 || (mut() && x === 2)) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
  return 1;
}

function capturedLocalAndShortCircuitBeforeCallElse(init: 1 | 2 | 3): 1 | 2 {
  let x: 1 | 2 | 3 = init;
  const three: 3 = 3;
  const mut = (): boolean => {
    x = three;
    return true;
  };
  if (x !== 1 && (mut() || x !== 2)) {
    return 1;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
}

// --- Soundness boundaries: stale narrowings after effects MUST stay rejected ---

function orFalseAfterRhsCallMustError(o: { v: 1 | 2 | 3 }): 3 {
  if (o.v === 1 || (mutateBox(o) && o.v === 2)) {
    return 3;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
}

function andTrueAfterRhsCallMustError(o: { v: 1 | 2 | 3 }): 2 | 3 {
  if (o.v !== 1 && (mutateBox(o) || o.v !== 2)) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
  return 2;
}

function orLeftCallAfterReadMustError(o: { v: 1 | 2 | 3 }): 1 | 2 {
  if ((o.v === 1 && mutateBox(o)) || o.v === 2) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
  return 1;
}

function orRightCallAfterReadMustError(o: { v: 1 | 2 | 3 }): 1 | 2 {
  if (o.v === 1 || (o.v === 2 && mutateBox(o))) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
  return 1;
}

function andRightCallAfterReadElseMustError(o: { v: 1 | 2 | 3 }): 1 | 2 {
  if (o.v !== 1 && (o.v !== 2 || mutateBox(o))) {
    return 1;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
}

function andLeftCallAfterReadElseMustError(o: { v: 1 | 2 | 3 }): 1 | 2 {
  if ((o.v !== 1 || mutateBox(o)) && o.v !== 2) {
    return 1;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
}

function outerCallAfterOrMustError(o: { v: 1 | 2 | 3 }): 1 | 2 {
  if ((o.v === 1 || o.v === 2) && mutateBox(o)) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
  return 1;
}

function outerCallAfterAndElseMustError(o: { v: 1 | 2 | 3 }): 1 | 2 {
  if ((o.v !== 1 && o.v !== 2) || mutateBox(o)) {
    return 1;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
}

function andCallFalseBranchMustError(o: { v: 1 | 2 | 3 }): 1 {
  if (o.v !== 1 && mutateBox(o)) {
    return 1;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
}

function assertCallAfterOrMustError(o: { v: 1 | 2 | 3 }): 1 | 2 {
  assert(o.v === 1 || (mutateBox(o) && o.v === 2));
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return o.v;
}

function aliasedPropWriteAfterReadMustError(
  o: { v: 1 | 2 | 3 },
  p: { v: 1 | 2 | 3 },
): 1 | 2 {
  const three: 3 = 3;
  if (o.v === 1 || (o.v === 2 && (p.v = three) === 3)) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return o.v;
  }
  return 1;
}

function localWriteInRhsMustError(init: 1 | 2 | 3): 1 | 2 {
  let x: 1 | 2 | 3 = init;
  const three: 3 = 3;
  if (x === 1 || (x = three) === 3) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
  return 1;
}

function localWriteInRhsAndFalseMustError(init: 1 | 2 | 3): 1 | 2 {
  let x: 1 | 2 | 3 = init;
  const three: 3 = 3;
  if (x !== 1 && (x !== 2 || (x = three) !== 3)) {
    return 1;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x;
  }
}
