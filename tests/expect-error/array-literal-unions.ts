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
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairOrNull(cond ? [0, 1] : null);
}

function directPairOrPairArg(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairOrPair(cond ? [0, 1] : [2, 3]);
}

function directPairOrStrArrArg(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairOrStrArr(cond ? [0, 1] : ["a"]);
}

function directMixedConst(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const mixedConst: [0, 1] | string[] = cond ? [0, 1] : ["a"];
}

function multiElementArrayOfTuples(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takePairs([
    [0, 1],
    [0, 1],
  ]);
}

function readonlyObjectFieldNull(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o1: { readonly a: [0, 1] | null } = { a: cond ? [0, 1] : null };
}

function readonlyObjectFieldPairs(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o2: { readonly a: [0, 1] | [2, 3] } = { a: cond ? [0, 1] : [2, 3] };
}

function readonlyObjectFieldMixed(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const o3: { readonly a: [0, 1] | string[] } = { a: cond ? [0, 1] : ["a"] };
}

function readonlyObjectFieldNullArg(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeRoObjNull({ a: cond ? [0, 1] : null });
}

function readonlyObjectFieldPairsArg(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
  takeRoObjPairs({ a: cond ? [0, 1] : [2, 3] });
}

function readonlyObjectFieldMixedArg(): void {
  // @skjs-expect-error Argument is not assignable to the parameter's type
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
