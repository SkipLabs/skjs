// Tests for warning on mutating a rest parameter inside a function body.
// Concrete mutable rest parameters are sound to mutate (JS allocates a fresh
// Array on each call), but mutating them is a code smell — SKJS should emit a
// non-fatal warning (SKJS2089) while leaving reads, non-mutating methods,
// copies, element-property writes, shadowed locals, and non-rest params quiet.

type Nums = number[];
type Pair = [string, number];

///////////////////////////////////////////////////////////////////////////////
// 1. Mutating Array methods on rest parameters
///////////////////////////////////////////////////////////////////////////////

function mutateMethods(...args: number[]): void {
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args.push(1);
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  const _popped = args.pop();
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  const _shifted = args.shift();
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  const _unshifted = args.unshift(0);
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  const _spliced = args.splice(0, 1);
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  const _rev = args.reverse();
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  const _filled = args.fill(0);
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  const _copied = args.copyWithin(0, 1);
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  const _sorted = args.sort();
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args["push"](2);
}

///////////////////////////////////////////////////////////////////////////////
// 2. Direct index / length / compound / update / destructuring writes
///////////////////////////////////////////////////////////////////////////////

function mutateIndexAndLength(...args: number[]): void {
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args[0] = 1;
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args.length = 0;
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  [args[0]] = [42];
}

function mutateTupleCompoundAndUpdate(...args: [number, number]): void {
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args[0] += 1;
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args[0]++;
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args[0]--;
}

function mutateLogicalAssign(...args: (number | undefined)[]): void {
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args[0] ??= 1;
}

function mutateTuple(...args: [string, number]): void {
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args[0] = "y";
}

function mutateAliases(...nums: Nums): void {
  // @skjs-expect-warning Mutating rest parameter 'nums' is discouraged; copy it first (e.g. '[...nums]') or mark it 'readonly'
  nums.push(1);
}

function mutateTupleAlias(...pair: Pair): void {
  // @skjs-expect-warning Mutating rest parameter 'pair' is discouraged; copy it first (e.g. '[...pair]') or mark it 'readonly'
  pair[0] = "z";
}

///////////////////////////////////////////////////////////////////////////////
// 3. Arrows, methods, constructors, closures, wrappers, conditional reassign
///////////////////////////////////////////////////////////////////////////////

function testArrowAndClosure(): void {
  const arrow = (...args: number[]): void => {
    // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
    args.push(1);
  };
  arrow(1, 2);
}

function captureAndMutate(...args: number[]): () => void {
  return (): void => {
    // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
    args.push(1);
  };
}

class RestWarnCtor {
  constructor(...args: number[]) {
    // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
    args.push(1);
  }
}

class RestWarnMethod {
  m(...args: number[]): void {
    // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
    args[0] = 1;
  }
}

function mutateThroughWrappers(...args: number[]): void {
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  // @skjs-expect-warning This assertion is unnecessary since it does not change the type of the expression
  (args as number[]).push(1);
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  (args satisfies number[]).push(2);
}

function conditionalReassign(cond: boolean, ...args: number[]): void {
  if (cond) {
    args = [...args];
  }
  // @skjs-expect-warning Mutating rest parameter 'args' is discouraged; copy it first (e.g. '[...args]') or mark it 'readonly'
  args.push(1);
}

///////////////////////////////////////////////////////////////////////////////
// 4. Cases that must NOT warn
///////////////////////////////////////////////////////////////////////////////

function nonMutatingUses(...args: number[]): number[] {
  const _first = args[0];
  const _len = args.length;
  const _mapped = args.map((x: number): number => x + 1);
  const _sliced = args.slice(0, 1);
  const copy = [...args];
  copy.push(1);
  return args;
}

function unconditionalReassign(...args: number[]): void {
  args = [...args];
  args.push(1);
}

function mutateElementProperty(...boxes: [{ x: number }]): void {
  boxes[0].x = 1;
}

function mutateRegularParam(arr: number[]): void {
  arr.push(1);
  arr[0] = 2;
}

function shadowedByBlock(...args: number[]): void {
  {
    const args: number[] = [1, 2];
    args.push(3);
    args[0] = 4;
  }
}

function shadowedByClosureParam(...args: number[]): void {
  const h = (args: number[]): void => {
    args.push(1);
    args[0] = 2;
  };
  h([]);
}

///////////////////////////////////////////////////////////////////////////////
// 5. Explicit readonly rest params: fatal error only (no extra warning)
///////////////////////////////////////////////////////////////////////////////

function explicitReadonlyArray(...args: readonly number[]): void {
  // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
  args.push(1);
}

function explicitReadonlyTuple(...args: readonly [string, number]): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  args[0] = "x";
}
