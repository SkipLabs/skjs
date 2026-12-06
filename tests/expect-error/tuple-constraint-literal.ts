// An array literal checked against a tuple-shaped generic constraint
// (issue #914, and the accept/reject half of #672).
//
// The literal's elements are fresh commitment type variables. When the
// committed tuple is checked against the constrained variable, growTVars used
// to seed EVERY element variable from the tuple's position-unioning methods
// (`pop(): T0 | T1 | ...`), sealing each sibling to the union of all
// positions; a literal whose every element matched its own position could
// still fail. Same-arity tuple pairs now seed from the positional fields
// only, which pair the elements one-to-one. Nested literals additionally
// check element-by-element against the constraint's positions, so the inner
// literals commit against their own positions too (#942).

// Exact match: tsc infers K = [0, 1].
declare function exact<K extends [0, 1]>(x: K): K;
function exactMatch(): void {
  const r = exact([0, 1]);
}

// Contextual widening: the literal's `5` satisfies the constraint's `number`.
declare function widen<K extends [0, number]>(x: K): K;
function widenedElement(): void {
  const r = widen([0, 5]);
}

// Same value in both positions: never conflated to begin with, and still fine.
declare function same<K extends [0, 0]>(x: K): K;
function sameValueElements(): void {
  const r = same([0, 0]);
}

// More than two positions.
declare function three<K extends [0, 1, 2]>(x: K): K;
function threePositions(): void {
  const r = three([0, 1, 2]);
}

// A union constraint position accepts either literal.
declare function unionElt<K extends [0 | 1, 0 | 1]>(x: K): K;
function unionConstraintPosition(): void {
  const r = unionElt([0, 1]);
}

// readonly tuple constraints take the same path.
declare function roExact<K extends readonly [0, 1]>(x: K): K;
function readonlyExactMatch(): void {
  const r = roExact([0, 1]);
}

declare function roWiden<K extends readonly [0, number]>(x: K): K;
function readonlyWidenedElement(): void {
  const r = roWiden([0, 5]);
}

// Nested tuple literals: each inner literal commits against its own
// constraint position rather than meeting the union of all positions through
// the tuple's number index and methods (#942).
declare function nest<K extends [[0, 1], [2, 3]]>(x: K): K;
function nestedTuples(): void {
  const r = nest([
    [0, 1],
    [2, 3],
  ]);
}

declare function nest3<K extends [[[0]]]>(x: K): K;
function nestedTuplesDepth3(): void {
  const r = nest3([[[0]]]);
}

// Arbitrary nesting depth: whole-tuple subtyping checks the covariant field
// getter before the contravariant setter when a field holds an uncommitted
// array literal, so inner literals commit against their own positions at any
// depth, and the faithfulness probe does not need a depth bound (#942).
declare function nest5<K extends [[[[[0]]]]]>(x: K): K;
function nestedTuplesDepth5(): void {
  const r = nest5([[[[[0]]]]]);
}

declare function nest6<K extends [[[[[[0]]]]]]>(x: K): K;
function nestedTuplesDepth6(): void {
  const r = nest6([[[[[[0]]]]]]);
}

declare function nest5ro<
  K extends readonly [readonly [readonly [readonly [readonly [0]]]]],
>(x: K): K;
function nestedTuplesDepth5Readonly(): void {
  const r = nest5ro([[[[[0]]]]]);
}

declare function nest5multi<K extends [[[[[0, 1], [2, 3]]]]]>(x: K): K;
function nestedTuplesDepth5Multi(): void {
  const r = nest5multi([
    [
      [
        [
          [0, 1],
          [2, 3],
        ],
      ],
    ],
  ]);
}

declare function nestInnerUnion<K extends [[0, 1] | [2, 3]]>(x: K): K;
function nestedInnerUnionValid(): void {
  const r1 = nestInnerUnion([[0, 1]]);
  const r2 = nestInnerUnion([[2, 3]]);
}

// Nested mismatches and unsound nested constraints must stay rejected.
function nestedMismatch(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = nest([
    [0, 1],
    [2, 9],
  ]);
}

function nestedDepth5Mismatch(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = nest5([[[[[1]]]]]);
}

declare function nestArms<K extends [[0, 1], [2, 3]] | [[4, 5], [6, 7]]>(
  x: K,
): K;
function nestedUnionArms(): void {
  const ok1 = nestArms([
    [0, 1],
    [2, 3],
  ]);
  const ok2 = nestArms([
    [4, 5],
    [6, 7],
  ]);
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const cross = nestArms([
    [0, 1],
    [6, 7],
  ]);
}

function nestedInnerUnionCross(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = nestInnerUnion([[0, 3]]);
}

declare function nestBranded<K extends [[0, 1]] & { foo: string }>(x: K): K;
function nestedIntersectionMissingMember(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = nestBranded([[0, 1]]);
}

function nestedAbstractConstraint<L extends [[0, number]]>(
  f: <K extends L>(x: K) => K,
): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = f([[0, 5]]);
}

declare function nestViaVar<B, K extends [[B]]>(b: B, x: K): K;
function nestedOpenConstraintVariable(): void {
  const good = nestViaVar("a", [["a"]]);
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const bad = nestViaVar("a", [[1]]);
}

// The same variable used for two parameters: two equal tuples agree.
declare function two<K extends [0, 1]>(a: K, b: K): K;
function twoParametersAgree(): void {
  const r = two([0, 1], [0, 1]);
}

// ...and two different tuples still do not.
function twoParametersDisagree(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = two([0, 1], [1, 0]);
}

// A genuinely mismatched position is still rejected, and the diagnostic still
// names both tuples rather than a single element.
declare function mismatch<K extends [0, 1]>(x: K): K;
function mismatchedElement(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, 2]'
  // @skjs-expect-error-line3 is not assignable to type '[0, 1]'
  const r = mismatch([0, 2]);
}

// An element of the wrong primitive kind is rejected too.
declare function kinds<K extends [0, "a"]>(x: K): K;
function mismatchedElementKind(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, "b"]'
  // @skjs-expect-error-line3 is not assignable to type '[0, "a"]'
  const r = kinds([0, "b"]);
}

// Arity mismatch keeps the whole-tuple diagnostic.
declare function arity<K extends [0, 1, 2]>(x: K): K;
function arityMismatch(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = arity([0, 1]);
}

// An array-shaped constraint still widens the literal's elements to the
// shared element type: arrays have no positional fields, so their method
// members remain the seeding channel.
type NumbersOrString = number[] | string;
declare function arrayConstrained<S extends NumbersOrString>(x: S): S;
function arrayConstraintWidens(): void {
  const r = arrayConstrained([1, 2, 3]);
}

// The bound variable flows on: the result satisfies the constraint's tuple,
// and a mismatched annotation is still rejected.
declare function flow<K extends [0, 1]>(x: K): K;
function resultFlowsToAnnotation(): void {
  const ok: [0, 1] = flow([0, 1]);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: [1, 0] = flow([0, 1]);
}

// Positional-only seeding must not loosen what a constraint means. The cases
// below have no tuple that faithfully summarises the constraint, and each
// must stay rejected.

// A union of tuples: a cross-product matching neither arm.
declare function arms<K extends [0, 1] | [2, 3]>(x: K): K;
function unionArmCrossProduct(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = arms([0, 3]);
}

// A union of tuples: an argument matching one arm exactly (tsc infers
// K = that arm).
function unionArmValidFirst(): void {
  const r = arms([0, 1]);
}
function unionArmValidSecond(): void {
  const r = arms([2, 3]);
}

// An intersection with a member the literal does not have -- `foo` would
// otherwise be readable but absent at runtime.
declare function branded<K extends [0, 1] & { foo: string }>(x: K): K;
function intersectionMissingMember(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = branded([0, 1]);
}

// ...including when the missing member is callable.
declare function withMethod<K extends [0, 1] & { m: () => string }>(x: K): K;
function intersectionMissingMethod(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = withMethod([0, 1]);
}

// A constraint that is itself an abstract type parameter: any same-shaped
// literal must not stand in for L.
function abstractConstraint<L extends [0, number]>(
  f: <K extends L>(x: K) => K,
): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = f([0, 5]);
}

// A constraint naming a still-open inference variable is checked against
// what that variable was inferred to be, not grown to admit the literal.
declare function viaVar<B, K extends [B]>(b: B, x: K): K;
function openConstraintVariable(): void {
  const good = viaVar("a", ["a"]);
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const bad = viaVar("a", [1]);
}

// A mutable tuple constraint whose positions are unions of literals: tsc
// infers K = [2, 3], which is unsound because the callee can legally write `0`
// into `x[0]` per `[0 | 2, 1 | 3]` (see `mutateUnionLit` below). Because
// mutable tuples are invariant in SKJS, `[2, 3]` is not a subtype of
// `[0 | 2, 1 | 3]`, so SKJS keeps `K = [0 | 2, 1 | 3]` (contextual widening)
// and rejects the narrow `[2, 3]` annotation. Use a `readonly` tuple
// constraint (below) when covariant narrowing to the argument's own element
// types is desired (#934).
declare function unionLit<K extends [0 | 2, 1 | 3]>(x: K): K;
function unionLiteralConstraintKeepsArgument(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '0 | 2'
  // @skjs-expect-error-line3 is not assignable to type '2'
  // @skjs-expect-error-line4 Value '0' is missing
  const r: [2, 3] = unionLit([2, 3]);
  const wide: [0 | 2, 1 | 3] = unionLit([2, 3]);
}

// An element outside its constraint position is still rejected.
function unionLiteralConstraintStillRejects(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[1, 3]'
  // @skjs-expect-error-line3 is not assignable to type '[0 | 2, 1 | 3]'
  const r = unionLit([1, 3]);
}

// A constrained type variable that is already closed (invariant/contravariant)
// or frozen (inside an admissibility / tuple-arm check) must validate an
// uncommitted array literal against its established binding rather than
// re-matching another arm of its constraint.
declare function unionFallback<
  B extends [0, 1] | [2, 3],
  K extends [B] | [[2, 3]],
>(b: B, x: K): K;
function frozenConstrainedTVarFallsThroughToNextArm(): void {
  const r = unionFallback([0, 1], [[2, 3]]);
}

declare function nestedFrozenConstrained<
  B extends [0, 1] | [2, 3],
  K extends [B],
>(b: B, x: K): [B, K];
function frozenConstrainedTVarRejectsMismatch(): void {
  const ok = nestedFrozenConstrained([0, 1], [[0, 1]]);
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const bad = nestedFrozenConstrained([0, 1], [[2, 3]]);
}

declare function writeBoxConstrained<K extends [0, 1] | [2, 3]>(
  box: { value: K },
  v: K,
): void;
function closedConstrainedTVarRejectsMismatch(): void {
  const box: { value: [0, 1] } = { value: [0, 1] };
  writeBoxConstrained(box, [0, 1]);
  // @skjs-expect-error Argument is not assignable to the parameter's type
  writeBoxConstrained(box, [2, 3]);
}

declare function passToConstrained<K extends [0, 1] | [2, 3]>(
  fn: (x: K) => void,
  v: K,
): void;
function contravariantConstrainedTVarRejectsMismatch(): void {
  const fn = (x: [0, 1]): void => {
    const z: 0 = x[0];
  };
  passToConstrained(fn, [0, 1]);
  // @skjs-expect-error Argument is not assignable to the parameter's type
  passToConstrained(fn, [2, 3]);
}

// Array-shaped and mixed tuple/array generic constraints must also preserve
// fresh literal precision and nested tuple context, while keeping soundness
// guards (intersections, abstract constraints, open constraint variables).
declare function litArr<K extends (2 | 3)[]>(x: K): K;
function arrayConstraintLiteralElements(): void {
  let r = litArr([2, 3]);
}

declare function roLitArr<K extends readonly (2 | 3)[]>(x: K): K;
function readonlyArrayConstraintLiteralElements(): void {
  let r = roLitArr([2, 3]);
  let narrow: readonly 2[] = roLitArr([2]);
}

declare function pairArr<K extends [0, 1][]>(x: K): K;
function arrayConstraintNestedTuples(): void {
  let r = pairArr([
    [0, 1],
    [0, 1],
  ]);
}

declare function tupOrPairArr<K extends [0, 1] | [0, 1][]>(x: K): K;
function mixedTupleOrPairArrayConstraint(): void {
  let okTup = tupOrPairArr([0, 1]);
  let r = tupOrPairArr([
    [0, 1],
    [0, 1],
  ]);
}

declare function tupOrLitArr<K extends [0, 1] | (2 | 3)[]>(x: K): K;
function mixedTupleOrLitArraySameArity(): void {
  let okTup = tupOrLitArr([0, 1]);
  let r = tupOrLitArr([2, 3]);
}

function mixedTupleOrLitArrayDifferentArity(): void {
  let r = tupOrLitArr([2, 3, 2]);
}

// Negative soundness cases for array constraints must remain rejected.
declare function arrBranded<K extends (0 | 1)[] & { foo: string }>(x: K): K;
function arrayConstraintIntersectionRejected(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  let r = arrBranded([0, 1]);
}

function arrayConstraintAbstractRejected<L extends (0 | 1)[]>(
  f: <K extends L>(x: K) => K,
): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  let r = f([0, 1]);
}

declare function viaArrVar<B, K extends B[]>(b: B, x: K): K;
function arrayConstraintOpenVariable(): void {
  let ok = viaArrVar("a", ["a"]);
  // @skjs-expect-error Argument is not assignable to the parameter's type
  let bad = viaArrVar("a", [1]);
}

function mixedTupleOrLitArrayMismatchRejected(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  let r = tupOrLitArr([0, 2]);
}

function arrayConstraintNestedTupleMismatchRejected(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  let r = pairArr([[0, 2]]);
}

// Soundness check for the mutable constraint above: the callee can legally
// mutate `x[0]` to `0` (per the constraint `[0 | 2, 1 | 3]`), so inferring
// `K = [2, 3]` as tsc does is unsound (r[0] would be 0 at runtime while typed
// `2`). SKJS keeps `K = [0 | 2, 1 | 3]` and rejects the narrow annotation.
function mutateUnionLit<K extends [0 | 2, 1 | 3]>(x: K): K {
  const zero: 0 = 0;
  x[0] = zero;
  return x;
}
function mutableConstraintPreventsUnsoundMutation(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '0 | 2'
  // @skjs-expect-error-line3 is not assignable to type '2'
  // @skjs-expect-error-line4 Value '0' is missing
  const r: [2, 3] = mutateUnionLit([2, 3]);
  const wide: [0 | 2, 1 | 3] = mutateUnionLit([2, 3]);
}

// Readonly tuple constraints are covariant: the callee cannot mutate `x`, so
// inferring `K` as the argument's own element types is sound (#934).
declare function roUnionLit<K extends readonly [0 | 2, 1 | 3]>(x: K): K;
function roUnionLiteralConstraintKeepsArgument(): void {
  const r: [2, 3] = roUnionLit([2, 3]);
  const ro: readonly [2, 3] = roUnionLit([2, 3]);
}

// In a `let` context (non-mostPrecise), a fresh literal element still keeps
// its precise literal type when its constraint position expects a literal.
function roUnionLiteralConstraintLetContext(): void {
  let r = roUnionLit([2, 3]);
  const ok: [2, 3] = r;
}

// An element outside its readonly constraint position is still rejected.
function roUnionLiteralConstraintRejectsOutOfBounds(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[1, 3]'
  // @skjs-expect-error-line3 is not assignable to type 'readonly [0 | 2, 1 | 3]'
  const r = roUnionLit([1, 3]);
}

// Mixed literal + non-literal position under a readonly constraint:
// position 0 expects a literal (`0 | 2` -> `2`), while position 1 expects
// `number` (not a literal, so `5` widens to `number`, matching tsc).
declare function roWidenUnion<K extends readonly [0 | 2, number]>(x: K): K;
function roMixedLiteralAndBase(): void {
  const r = roWidenUnion([2, 5]);
  const ok: [2, number] = r;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Full type 'number'
  // @skjs-expect-error-line3 is not assignable to specific type '5'
  const tooNarrow: [2, 5] = r;
}

// Non-literal variable elements under a union-of-base-types readonly constraint.
declare function roBaseUnion<
  K extends readonly [number | string, boolean | number],
>(x: K): K;
function roBaseUnionKeepsArgument(n: number, b: boolean): void {
  const r: [number, boolean] = roBaseUnion([n, b]);
}

// Subclass elements under a readonly tuple constraint.
class TupleAnimal {
  a: number = 0;
}
class TupleDog extends TupleAnimal {
  d: number = 1;
}
declare function roClassTuple<K extends readonly [TupleAnimal, TupleAnimal]>(
  x: K,
): K;
function roSubclassTupleKeepsArgument(d: TupleDog, a: TupleAnimal): void {
  const r: [TupleDog, TupleAnimal] = roClassTuple([d, a]);
}

// Nested readonly tuples: both outer and inner positions keep the argument's
// element types.
declare function roNestUnion<
  K extends readonly [readonly [0 | 2, 1 | 3], readonly [4 | 6, 5 | 7]],
>(x: K): K;
function roNestedTuplesKeepArgument(): void {
  const r: [[2, 3], [6, 7]] = roNestUnion([
    [2, 3],
    [6, 7],
  ]);
}

// Mixed readonly/mutable nesting: a mutable inner tuple cannot narrow because
// the callee can mutate `x[0][0] = 0`; a mutable outer tuple cannot narrow
// because the callee can replace `x[0] = [0, 1]`.
function mutateInnerTuple<K extends readonly [[0 | 2, 1 | 3]]>(x: K): K {
  const zero: 0 = 0;
  x[0][0] = zero;
  return x;
}
function roOuterMutableInnerStaysWide(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '0 | 2'
  // @skjs-expect-error-line3 is not assignable to type '2'
  // @skjs-expect-error-line4 Value '0' is missing
  const r: [[2, 3]] = mutateInnerTuple([[2, 3]]);
  const wide: [[0 | 2, 1 | 3]] = mutateInnerTuple([[2, 3]]);
}

function mutateOuterTuple<K extends [readonly [0 | 2, 1 | 3]]>(x: K): K {
  x[0] = [0, 1];
  return x;
}
function mutableOuterRoInnerStaysWide(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 This would not be an error if this field were readonly
  const r: [[2, 3]] = mutateOuterTuple([[2, 3]]);
  const wide: [readonly [0 | 2, 1 | 3]] = mutateOuterTuple([[2, 3]]);
}

// Union of readonly tuples: each matching arm keeps the argument's elements,
// while cross-products stay rejected.
declare function roArmsUnion<
  K extends readonly [0 | 2, 1 | 3] | readonly [4 | 6, 5 | 7],
>(x: K): K;
function roUnionArmsKeepArgument(): void {
  const r1: [2, 3] = roArmsUnion([2, 3]);
  const r2: [6, 7] = roArmsUnion([6, 7]);
}
function roUnionArmsRejectCrossProduct(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const bad = roArmsUnion([2, 7]);
}

// Multi-parameter call with a readonly tuple constraint: same literal tuple
// infers `[2, 3]`, distinct tuples infer their union `[2, 3] | [0, 1]`.
declare function roTwoUnion<K extends readonly [0 | 2, 1 | 3]>(a: K, b: K): K;
function roTwoParamsSame(): void {
  const r: [2, 3] = roTwoUnion([2, 3], [2, 3]);
}
function roTwoParamsDistinct(): void {
  const r: [2, 3] | [0, 1] = roTwoUnion([2, 3], [0, 1]);
}
function roTwoParamsRejectBadSecond(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r = roTwoUnion([2, 3], [0, 9]);
}

// Intersection of readonly and mutable tuple constraints must stay wide (the
// mutable part allows mutation inside the callee).
declare function roAndMutUnion<
  K extends readonly [0 | 2, 1 | 3] & [0 | 2, 1 | 3],
>(x: K): K;
function roAndMutIntersectionStaysWide(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '0 | 2'
  // @skjs-expect-error-line3 is not assignable to type '2'
  // @skjs-expect-error-line4 Value '0' is missing
  const r: [2, 3] = roAndMutUnion([2, 3]);
  const wide: [0 | 2, 1 | 3] = roAndMutUnion([2, 3]);
}

// Aliasing soundness: if an uncommitted array literal variable is passed to a
// readonly-constrained generic that returns it at `K = [2, 3]`, mutating the
// original variable to `0` must be rejected so `r` cannot observe `0` at type
// `2`.
function roAliasedMutationAfterCall(): void {
  const arr = [2, 3];
  const r = roUnionLit(arr);
  const zero: 0 = 0;
  // @skjs-expect-error Type is not assignable to the assignment target's type
  // @skjs-expect-error-line2 Type '0'
  // @skjs-expect-error-line3 is not assignable to type '2'
  // @skjs-expect-error-line4 Value '0' is missing
  arr[0] = zero;
  const ok: [2, 3] = r;
}
function roAliasedMutationOutOfConstraint(): void {
  let saved: readonly [0 | 2, 1 | 3] = [0, 1];
  const save = <K extends readonly [0 | 2, 1 | 3]>(x: K): K => {
    saved = x;
    return x;
  };
  const arr = [2, 3];
  const r = save(arr);
  // @skjs-expect-error Type is not assignable to the assignment target's type
  arr[0] = 99;
}

// Mutating a literal numeric index on an uncommitted `let` array literal
// invalidates its fresh literal elements (`freshElts`): subsequent tuple,
// array, or readonly-tuple-constrained uses must not treat the mutated slot as
// still holding its initial literal value.
function mutatedLetArrayLitToTuple(): void {
  let arr = [2, 3];
  arr[0] = 99;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: [2, 3] = arr;
}
function mutatedLetArrayLitWrongKind(): void {
  let arr = [2, 3];
  arr[0] = "oops";
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: [2, 3] = arr;
}
function mutatedLetArrayLitToArray(): void {
  let arr = [2, 3];
  arr[0] = 99;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: (2 | 3)[] = arr;
}
function mutatedLetArrayLitToReadonlyConstraint(): void {
  let arr = [2, 3];
  arr[0] = 99;
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const r: [2, 3] = roUnionLit(arr);
}
function mutatedLetArrayLitNestedAlias(): void {
  let arr = [2, 3];
  const outer = [arr];
  arr[0] = 99;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: [[2, 3]] = outer;
}
// Preservation: valid widened uses after a numeric-index write stay accepted.
function mutatedLetArrayLitValidUses(): void {
  let a1 = [2, 3];
  a1[0] = 99;
  a1.push(100);

  let a2 = [2, 3];
  a2[0] = 99;
  const okTuple: [number, number] = a2;

  let a3 = [2, 3];
  a3[0] = 99;
  const okArr: number[] = a3;
}

// Non-fresh literal elements (`two: 2`, `2 as const`, `a: "a"`, `t: true`,
// `one: 1n`) under a readonly tuple constraint with base-type positions should
// stay narrow (matching tsc), while direct fresh literals (`5`, `"b"`, `false`,
// `2n`) widen to their base primitive types.
declare function roNumPair<K extends readonly [number, number]>(x: K): K;
declare function roStrPair<K extends readonly [string, string]>(x: K): K;
declare function roBoolPair<K extends readonly [boolean, boolean]>(x: K): K;
declare function roBigPair<K extends readonly [bigint, bigint]>(x: K): K;
declare function roTplPair<K extends readonly [`#${string}`, number]>(x: K): K;

function roNonFreshNumberVar(): void {
  const two: 2 = 2;
  const r = roNumPair([two, 5]);
  const ok: [2, number] = r;
}
function roNonFreshNumberVarLet(): void {
  const two: 2 = 2;
  let r = roNumPair([two, 5]);
  const ok: [2, number] = r;
}
function roNonFreshAsConstLet(): void {
  let r = roNumPair([2 as const, 5]);
  const ok: [2, number] = r;
}
function roNonFreshStringVar(): void {
  const a: "a" = "a";
  const r = roStrPair([a, "b"]);
  const ok: ["a", string] = r;
}
function roNonFreshBoolVar(): void {
  const t: true = true;
  const r = roBoolPair([t, false]);
  const ok: [true, boolean] = r;
}
function roNonFreshBigIntVar(): void {
  const one: 1n = 1n;
  const r = roBigPair([one, 2n]);
  const ok: [1n, bigint] = r;
}
function roFreshSecondElementStillWidens(): void {
  const two: 2 = 2;
  const r = roNumPair([two, 5]);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Full type 'number'
  const bad: [2, 5] = r;
}
function roNonFreshUnionAndTemplateVars(u: 0 | 2, s: `#${string}`): void {
  const r1: [0 | 2, number] = roNumPair([u, 5]);
  const r2: [`#${string}`, string] = roStrPair([s, "hi"]);
  const r3 = roTplPair(["#abc", 5]);
  const r3Ok: ["#abc", number] = r3;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Full type 'number'
  // @skjs-expect-error-line3 is not assignable to specific type '5'
  const r3Bad: ["#abc", 5] = r3;
}

// Nested union-of-tuples under a readonly outer tuple constraint:
//   - Different-arity inner union arms (`readonly [0 | 2] | readonly [4 | 6, 5 | 7]`)
//   - Same-arity inner union arms with per-arm literal expectations
//     (`readonly [0 | 2, number] | readonly [number, 1 | 3]`)
//   - Mixed readonly/mutable inner union (`readonly [0 | 2, 1 | 3] | [4 | 6, 5 | 7]`)
//     where the readonly arm narrows and the mutable arm commits to that arm's
//     element types (staying wide for soundness).
declare function roNestedDiffArity<
  K extends readonly [readonly [0 | 2] | readonly [4 | 6, 5 | 7]],
>(x: K): K;
declare function roNestedSameArityMixedLit<
  K extends readonly [readonly [0 | 2, number] | readonly [number, 1 | 3]],
>(x: K): K;
declare function roNestedMixedMut<
  K extends readonly [readonly [0 | 2, 1 | 3] | [4 | 6, 5 | 7]],
>(x: K): K;

function roNestedDiffArityFirstArm(): void {
  const r = roNestedDiffArity([[2]]);
  const ok: [[2]] = r;
}
function roNestedDiffAritySecondArm(): void {
  const r = roNestedDiffArity([[6, 7]]);
  const ok: [[6, 7]] = r;
}
function roNestedDiffArityRejectCrossProduct(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const bad = roNestedDiffArity([[2, 7]]);
}
function roNestedSameArityMixedLitInference(): void {
  const r1 = roNestedSameArityMixedLit([[2, 5]]);
  const ok1: [[2, number]] = r1;
  const r2 = roNestedSameArityMixedLit([[5, 3]]);
  const ok2: [[number, 3]] = r2;
}
function roNestedMixedMutReadonlyArm(): void {
  const r = roNestedMixedMut([[2, 3]]);
  const ok: [[2, 3]] = r;
}
function roNestedMixedMutMutableArmStaysWide(): void {
  const r = roNestedMixedMut([[6, 7]]);
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const tooNarrow: [[6, 7]] = r;
  const wide: [[4 | 6, 5 | 7]] = r;
}

// Object literals with synthetic index signatures inside tuple-constrained
// generics (`readonly [{ [k: string]: number }]` and `[{ [k: string]: number }]`):
// Case 2a' must pass `boundBeforeConstraint` to `subst.grow` so synthetic
// indexes freshly bound by the constraint check are sealed into real indexes
// instead of stripped.
declare function roIdxTuple<K extends readonly [{ [k: string]: number }]>(
  x: K,
): K;
declare function mutIdxTuple<K extends [{ [k: string]: number }]>(x: K): K;

function roIdxTupleFreshObjLit(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '{ a: number; }'
  // @skjs-expect-error-line3 is not assignable to type '{ get a(): number; set a(v: number); [k: string]: number; }'
  // @skjs-expect-error-line4 Missing index signature 'k' in source type
  const r = roIdxTuple([{ a: 1 }]);
  const okIdx: [{ [k: string]: number }] = r;
  const okProp: [{ a: number }] = r;
}
function mutIdxTupleFreshObjLit(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '{ a: number; }'
  // @skjs-expect-error-line3 is not assignable to type '{ [k: string]: number; }'
  // @skjs-expect-error-line4 Missing index signature 'k' in source type
  const r = mutIdxTuple([{ a: 1 }]);
  const okIdx: [{ [k: string]: number }] = r;
}

// Additional edge cases: explicit type arguments, null/undefined elements,
// negative/string/boolean/bigint literal positions, and mutated `const` array
// literal passed to a readonly tuple constraint.
declare function roNullablePair<
  K extends readonly [number | null, string | undefined],
>(x: K): K;
declare function roPrimLitQuad<
  K extends readonly [-5 | 5, "a" | "b", true | "yes", 1n | 2n],
>(x: K): K;

function roExplicitTypeArgs(): void {
  const ok: [2, 3] = roUnionLit<[2, 3]>([2, 3]);
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const bad = roUnionLit<[2, 3]>([0, 1]);
}
function roNullableElements(): void {
  const n1: [null, undefined] = roNullablePair([null, undefined]);
  const n2 = roNullablePair([5, "a"]);
  const n2Ok: [number, string] = n2;
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Full type 'number'
  // @skjs-expect-error-line3 is not assignable to specific type '5'
  const n2Bad: [5, "a"] = n2;
}
function roAllPrimitiveLiteralKinds(): void {
  const p: [-5, "a", true, 1n] = roPrimLitQuad([-5, "a", true, 1n]);
}
function mutatedConstArrayLitRejectedByReadonlyConstraint(): void {
  const arr = [2, 3];
  arr[0] = 0;
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const bad = roUnionLit(arr);
}
