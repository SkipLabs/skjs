// Unions containing uncommitted array literals (e.g. `cond ? [0, 1] : null`,
// `cond ? [0, 1] : [2, 3]`, `cond ? [0, 1] : ["a"]`, or multi-element nested
// literals like `[[0, 1], [0, 1]]` against `[0, 1][]`) in direct targets,
// readonly object fields, and nested tuple constraints.

declare const cond: boolean;

declare function takePairOrNull(x: [0, 1] | null): void;
declare function takePairOrPair(x: [0, 1] | [2, 3]): void;
declare function takePairOrStrArr(x: [0, 1] | string[]): void;
declare function takePairs(x: [0, 1][]): void;
declare function takeRoObjNull(x: { readonly a: [0, 1] | null }): void;
declare function takeRoObjPairs(x: { readonly a: [0, 1] | [2, 3] }): void;
declare function takeRoObjMixed(x: { readonly a: [0, 1] | string[] }): void;

function directPairOrNullArg(): void {
  takePairOrNull(cond ? [0, 1] : null);
}

function directPairOrPairArg(): void {
  takePairOrPair(cond ? [0, 1] : [2, 3]);
}

function directPairOrStrArrArg(): void {
  takePairOrStrArr(cond ? [0, 1] : ["a"]);
}

function directMixedConst(): void {
  const mixedConst: [0, 1] | string[] = cond ? [0, 1] : ["a"];
}

function multiElementArrayOfTuples(): void {
  takePairs([
    [0, 1],
    [0, 1],
  ]);
}

function readonlyObjectFieldNull(): void {
  const o1: { readonly a: [0, 1] | null } = { a: cond ? [0, 1] : null };
}

function readonlyObjectFieldPairs(): void {
  const o2: { readonly a: [0, 1] | [2, 3] } = { a: cond ? [0, 1] : [2, 3] };
}

function readonlyObjectFieldMixed(): void {
  const o3: { readonly a: [0, 1] | string[] } = { a: cond ? [0, 1] : ["a"] };
}

function readonlyObjectFieldNullArg(): void {
  takeRoObjNull({ a: cond ? [0, 1] : null });
}

function readonlyObjectFieldPairsArg(): void {
  takeRoObjPairs({ a: cond ? [0, 1] : [2, 3] });
}

function readonlyObjectFieldMixedArg(): void {
  takeRoObjMixed({ a: cond ? [0, 1] : ["a"] });
}

declare function nestUnion<K extends [[0, 1] | [2, 3]]>(x: K): K;
declare function nestNullable<K extends [[0, 1] | null]>(x: K): K;
function nestedGenericUnionLiterals(): void {
  const r1 = nestUnion([cond ? [0, 1] : [2, 3]]);
  const r2 = nestNullable([cond ? [0, 1] : null]);
}

// Negative cases must remain rejected.
function unionMismatchRejected1(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairOrNull(cond ? [0, 2] : null);
}

function unionMismatchRejected2(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairOrPair(cond ? [0, 3] : [2, 3]);
}

function unionMismatchRejected3(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairs([
    [0, 1],
    [0, 2],
  ]);
}

function unionMismatchRejected4(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: { readonly a: [0, 1] | null } = { a: cond ? [0, 2] : null };
}

function unionMismatchRejected5(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  const bad = nestUnion([cond ? [0, 3] : [2, 3]]);
}

function unionNonLiteralBranchRejected(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairOrPair(cond ? [0, 1] : null);
}

// Type aliases to Array<T> / ReadonlyArray<T> inside union targets must still
// expose their element type for contextual array-literal widening.
type NumLits = (0 | 1)[];
type NumLitsOrNull = (0 | 1)[] | null;
type ReadonlyNumLits = readonly (0 | 1)[];
type Pairs = [0, 1][];

declare function takeNumLitsOrNull(x: NumLits | null): void;
declare function takeNumLitsOrNullAlias(x: NumLitsOrNull): void;
declare function takeRoNumLitsOrNull(x: ReadonlyNumLits | null): void;
declare function takePairsOrTuple(x: Pairs | [2, 3]): void;

function aliasedArrayUnionArg(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeNumLitsOrNull([0, 1]);
}

function aliasedArrayUnionAliasArg(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeNumLitsOrNullAlias([0, 1]);
}

function aliasedReadonlyArrayUnionArg(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeRoNumLitsOrNull([0, 1]);
}

function aliasedPairsOrTupleArg(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairsOrTuple([[0, 1]]);
}

function aliasedArrayUnionMismatchRejected(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeNumLitsOrNull([0, 2]);
}

function aliasedPairsOrTupleMismatchRejected(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairsOrTuple([[0, 2]]);
}
