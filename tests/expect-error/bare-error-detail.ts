// Error-detail rendering shapes for subtype failures (issue #672).

// Both sides are pure type parameters (no insts), so no frame renders a
// clause pair; the fall-back prints the type pair, anchored at the type
// parameters' declarations.
function id2<T, U>(x: T): U {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'T'
  // @skjs-expect-error-line3 is not assignable to type 'U'
  return x;
}

// A literal matching a tuple constraint checks, so it renders no pair at all
// (#914; behaviour pinned in tuple-constraint-literal.ts).
declare function g2<K extends [0, 1]>(x: K): K;
function tupleConstraint(): void {
  const r = g2([0, 1]);
}

// A genuinely mismatched operand gets the readable pair, and K's expanded
// constraint renders as the tuple it denotes rather than the object form
// listing every array method.
declare function fk<K extends [0, 1]>(x: K): K;
function nonTupleOperand(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '5'
  // @skjs-expect-error-line3 is not assignable to type '[0, 1]'
  const r = fk(5);
}

// Primitive literals render as TypeScript source syntax: the numeric literal
// type bare (`1`), the string literal type double-quoted (`"1"`), keeping the
// two sides of the mismatch distinguishable.
function indistinguishableLiteralKinds(x: 1): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '1'
  // @skjs-expect-error-line3 is not assignable to type '"1"'
  const y: "1" = x;
}

// An intersection with an extra member: the object form shows `foo` -- the
// member the failure is actually about -- and must keep doing so.
declare function hx<K extends [0, 1] & { foo: string }>(x: K): K;
function extraMemberShown(): void {
  const arg: [0, 1] = [0, 1];
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, 1]'
  // @skjs-expect-error-line3 is not assignable to type {
  const r = hx(arg);
}

// A readonly tuple expansion renders as the readonly tuple it is.
declare function gr<K extends readonly [0, 1]>(x: K): K;
function readonlyTupleConstraint(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, 2]'
  // @skjs-expect-error-line3 is not assignable to type 'readonly [0, 1]'
  const r = gr([0, 2]);
}

// A direct tuple annotation checks element-by-element, and the error names
// the element that was actually rejected — not the union the failed check
// grew the element's commitment variable into (issue #935).
function directTupleElementMismatch(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '2'
  // @skjs-expect-error-line3 is not assignable to type '1'
  const x: [0, 1] = [0, 2];
}

// The #935 fix is not literal-kind-specific: same-kind string and boolean
// literal elements name the rejected element too (tsc agrees).
function directTupleStringMismatch(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '"c"'
  // @skjs-expect-error-line3 is not assignable to type '"b"'
  const x: ["a", "b"] = ["a", "c"];
}

function directTupleBoolMismatch(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type 'true'
  // @skjs-expect-error-line3 is not assignable to type 'false'
  const x: [true, false] = [true, true];
}

// A union target element is named as the union, and the rejected literal as
// the source (tsc agrees).
function directTupleUnionTargetMismatch(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '2'
  // @skjs-expect-error-line3 is not assignable to type '0 | 1'
  const x: [0 | 1] = [2];
}

// A genuine union source is NOT set-subtracted against the target: `1 | 2`
// really is the source element, and tsc reports the whole union here too.
function directTupleUnionSource(decl: 1 | 2): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '1 | 2'
  // @skjs-expect-error-line3 is not assignable to type '1'
  const x: [1] = [decl];
}

// ...but the grown-state contamination is deeper than the top-level element:
// inside an object element, the failing field check grows the field's
// commitment variable, and the nested error still renders the union `0 | 1`
// where tsc reports `1` (#935 family, not fixed at depth).
function directTupleObjectFieldMismatch(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '0 | 1'
  // @skjs-expect-error-line3 is not assignable to type '0'
  const x: [{ a: 0 }, number] = [{ a: 1 }, 0];
}

// Same at a nested tuple element: tsc reports `1`, SKJS still renders the
// grown `0 | 1` (#935 family).
function directTupleNestedMismatch(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type '0 | 1'
  // @skjs-expect-error-line3 is not assignable to type '0'
  const x: [[0], number] = [[1], 0];
}

// Expanded Array<T> and ReadonlyArray<T> constraints (#672 residual) render
// in tsc shorthand (`(0 | 1)[]` / `readonly (0 | 1)[]`) rather than dumping
// all stub methods and emitting a spurious `#`-disambiguation note.
declare function arrConstraint<K extends Array<0 | 1>>(x: K): K;
function arrayConstraintDump(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '5'
  // @skjs-expect-error-line3 is not assignable to type '(0 | 1)[]'
  const r = arrConstraint(5);
}

declare function roArrConstraint<K extends ReadonlyArray<0 | 1>>(x: K): K;
function readonlyArrayConstraintDump(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '5'
  // @skjs-expect-error-line3 is not assignable to type 'readonly (0 | 1)[]'
  const r = roArrConstraint(5);
}

// Intersection guards: extra named/symbol/index members on an array or tuple
// constraint must NOT be hidden by shorthand rendering.
declare function arrExtraMember<K extends Array<0 | 1> & { foo: string }>(
  x: K,
): K;
function arrayExtraMemberShown(arg: Array<0 | 1>): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '(0 | 1)[]'
  // @skjs-expect-error-line3 is not assignable to type {
  const r = arrExtraMember(arg);
}

declare const extraSym: unique symbol;
declare function tupleExtraSym<K extends [0, 1] & { [extraSym]: string }>(
  x: K,
): K;
function tupleExtraSymbolShown(arg: [0, 1]): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, 1]'
  // @skjs-expect-error-line3 is not assignable to type {
  const r = tupleExtraSym(arg);
}

declare function tupleExtraIndex<
  K extends [0, 1] & { readonly [k: string]: number | object },
>(x: K): K;
function tupleExtraIndexShown(arg: [0, 1]): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, 1]'
  // @skjs-expect-error-line3 is not assignable to type {
  const r = tupleExtraIndex(arg);
}

// Rescued pairs inside nested generic containers (#672 item 2): keep the
// precise leaf pair (`5` vs `0 | 1`), with stub positions re-anchored in user
// source (file anchors verified in tests/ErrorRescueDetail.sk).
declare function wrapNestedArray<K extends 0 | 1>(x: Array<Array<K>>): K;
function nestedArrayConstraintMismatch(a: Array<Array<5>>): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '5'
  // @skjs-expect-error-line3 is not assignable to type '0 | 1'
  const r = wrapNestedArray(a);
}

declare function wrapNestedReadonlyArray<K extends 0 | 1>(
  x: ReadonlyArray<ReadonlyArray<K>>,
): K;
function nestedReadonlyArrayConstraintMismatch(
  a: ReadonlyArray<ReadonlyArray<5>>,
): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '5'
  // @skjs-expect-error-line3 is not assignable to type '0 | 1'
  const r = wrapNestedReadonlyArray(a);
}

declare function wrapMap<K extends 0 | 1>(x: Map<string, K>): K;
function mapConstraintMismatch(a: Map<string, 5>): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '5'
  // @skjs-expect-error-line3 is not assignable to type '0 | 1'
  const r = wrapMap(a);
}

// #672 follow-up edge cases in arrayShorthand / tupleShorthand:

// Well-known Symbol.* other than Symbol.iterator (e.g. Symbol.toStringTag)
// shares the same `constant(Symbol)` prefix as Symbol.iterator; currently
// hasOnlyArrayProtocolExtras accepts it, so both sides print identically.
declare function arrExtraWellKnownSym<
  K extends Array<0 | 1> & { [Symbol.toStringTag]: string },
>(x: K): K;
function arrayExtraWellKnownSymbol(arg: Array<0 | 1>): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '(0 | 1)[]'
  // @skjs-expect-error-line3 is not assignable to type '(0 | 1)[]'
  const r = arrExtraWellKnownSym(arg);
}

declare function tupleExtraWellKnownSym<
  K extends [0, 1] & { [Symbol.toStringTag]: string },
>(x: K): K;
function tupleExtraWellKnownSymbol(arg: [0, 1]): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, 1]'
  // @skjs-expect-error-line3 is not assignable to type '[0, 1]'
  const r = tupleExtraWellKnownSym(arg);
}

// ReadonlyArray intersected with a mutable-only Array method name (`push`):
// currently arrayShorthand allows all mutable Array method names even when
// isReadonly is true, hiding `push: string`.
declare function roArrExtraPush<
  K extends ReadonlyArray<0 | 1> & { push: string },
>(x: K): K;
function readonlyArrayExtraPush(arg: ReadonlyArray<0 | 1>): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type 'readonly (0 | 1)[]'
  // @skjs-expect-error-line3 is not assignable to type 'readonly (0 | 1)[]'
  const r = roArrExtraPush(arg);
}

// Readonly tuple intersected with a mutable-tuple-only method name (`concat`):
// currently tupleShorthand allows SKJS_ArrayAndTupleBase methods even on
// readonly tuples, hiding `concat: string`.
declare function roTupleExtraConcat<
  K extends readonly [0, 1] & { concat: string },
>(x: K): K;
function readonlyTupleExtraConcat(arg: readonly [0, 1]): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type 'readonly [0, 1]'
  // @skjs-expect-error-line3 is not assignable to type 'readonly [0, 1]'
  const r = roTupleExtraConcat(arg);
}

// Empty readonly tuple constraint: currently tupleShorthand returns
// isReadonly=false when arity is 0, printing `'[]'` instead of `'readonly []'`.
declare function roEmptyTuple<K extends readonly []>(x: K): K;
function readonlyEmptyTupleConstraint(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '5'
  // @skjs-expect-error-line3 is not assignable to type '[]'
  const r = roEmptyTuple(5);
}

// Tuple with asymmetric positional setter (`get 0(): 0; set 0(v: number)`):
// currently tupleShorthand ignores `field.set` and prints `'[... & ..., 1]'`.
declare function tupleAsymmetricPos<K extends [0, 1] & { 0: number }>(x: K): K;
function tupleAsymmetricPositional(arg: [0, 1]): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, 1]'
  // @skjs-expect-error-line3 is not assignable to type '[... & ..., 1]'
  const r = tupleAsymmetricPos(arg);
}

// Tuple with mutable `length: 2` or mutable number index: currently
// tupleShorthand ignores `length`'s mutability and `fields.numberIndex`.
declare function tupleMutableLength<K extends [0, 1] & { length: 2 }>(x: K): K;
function tupleMutableLengthMember(arg: [0, 1]): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, 1]'
  // @skjs-expect-error-line3 is not assignable to type '[0, 1]'
  const r = tupleMutableLength(arg);
}

declare function tupleMutableNumIdx<K extends [0, 1] & { [n: number]: 0 | 1 }>(
  x: K,
): K;
function tupleMutableNumberIndex(arg: [0, 1]): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '[0, 1]'
  // @skjs-expect-error-line3 is not assignable to type '[0, 1]'
  const r = tupleMutableNumIdx(arg);
}

// Mutable Array with a mutable protocol method (`push` is readonly on Array):
// currently arrayShorthand does not check that protocol methods stay readonly.
declare function arrMutablePush<
  K extends Array<0 | 1> & { push: (elt: 0 | 1) => void },
>(x: K): K;
function arrayMutablePushMember(arg: Array<0 | 1>): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  // @skjs-expect-error-line2 Type '(0 | 1)[]'
  // @skjs-expect-error-line3 is not assignable to type '(0 | 1)[]'
  const r = arrMutablePush(arg);
}
