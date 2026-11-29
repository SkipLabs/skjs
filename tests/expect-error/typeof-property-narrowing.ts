// Property-access `typeof` narrowing tests:
// `typeof x.a === "<tag>"`, `!==`, reversed order, nested paths (`x.a.b.c`),
// `this.prop`, optional properties, union discrimination, unknown/generic
// fields, loose `==`/`!=`, optional chaining, impossible-comparison warnings,
// and soundness invalidation on mutations / aliases / side-effecting calls.

declare function sideEffect(): void;

///////////////////////////////////////////////////////////////////////////////
// 1. Single-property typeof narrowing for all runtime tags
///////////////////////////////////////////////////////////////////////////////

function propString(x: { a: string | number }): string {
  if (typeof x.a === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return "";
  }
}

function propStringElse(x: { a: string | number }): number {
  if (typeof x.a === "string") {
    return 0;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
}

function propNumber(x: { a: number | string }): number {
  if (typeof x.a === "number") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return 0;
  }
}

function propBoolean(x: { a: boolean | string }): boolean {
  if (typeof x.a === "boolean") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return false;
  }
}

function propBigint(x: { a: bigint | number }): bigint {
  if (typeof x.a === "bigint") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return 0n;
  }
}

function propSymbol(x: { a: symbol | string }, fallback: symbol): symbol {
  if (typeof x.a === "symbol") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return fallback;
  }
}

function propUndefined(x: { a: number | undefined }): number {
  if (typeof x.a === "undefined") {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const u: undefined = x.a;
    return 0;
  } else {
    return 0;
  }
}

function propUndefinedElse(x: { a: number | undefined }): number {
  if (typeof x.a === "undefined") {
    return 0;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
}

function propFunction(x: { a: (() => number) | string }): number {
  if (typeof x.a === "function") {
    // @skjs-expect-error This expression is not callable
    return x.a();
  } else {
    return 0;
  }
}

function propFunctionElse(x: { a: (() => number) | string }): string {
  if (typeof x.a === "function") {
    return "";
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
}

// Soundness: like bare `typeof x === "function"`, an object arm with unknown
// callability survives the "function" branch because a function with extra
// properties inhabits `{ k: number }`.
function propFunctionVsObject(x: {
  a: (() => void) | { k: number };
}): () => void {
  if (typeof x.a === "function") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return () => {};
  }
}

function propObject(x: { a: { k: number } | string }): number {
  if (typeof x.a === "object") {
    // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
    return x.a.k;
  } else {
    return 0;
  }
}

function propObjectWithNull(x: { a: { k: number } | null | string }): number {
  if (typeof x.a === "object") {
    if (x.a !== null) {
      // @skjs-expect-error This index key is not assignable to the index signature: expected 'number', got 'string'
      return x.a.k;
    }
    return 0;
  } else {
    return 0;
  }
}

// `typeof null === "object"`, so null stays in the "object" branch.
function propObjectKeepsNull(x: { a: { k: number } | null }): { k: number } {
  if (typeof x.a === "object") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return { k: 0 };
  }
}

///////////////////////////////////////////////////////////////////////////////
// 2. Inequality (!==) and reversed operand order
///////////////////////////////////////////////////////////////////////////////

function propNotEqual(x: { a: string | number }): number {
  if (typeof x.a !== "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return 0;
  }
}

function propNotEqualElse(x: { a: string | number }): string {
  if (typeof x.a !== "string") {
    return "";
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
}

function propReversed(x: { a: string | number }): string {
  if ("string" === typeof x.a) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return "";
  }
}

function propReversedNotEqual(x: { a: string | number }): number {
  if ("string" !== typeof x.a) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return 0;
  }
}

// Loose equality `==` / `!=` emits the eqeqeq warning and narrows nothing.
function propLooseEqualityDoesNotNarrow(x: { a: string | number }): string {
  // @skjs-expect-warning Unexpected '=='; use '===' instead (loose equality coerces its operands)
  if (typeof x.a == "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return "";
}

///////////////////////////////////////////////////////////////////////////////
// 3. Optional properties
///////////////////////////////////////////////////////////////////////////////

function propOptionalString(x: { a?: string | number }): string {
  if (typeof x.a === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return "";
  }
}

function propOptionalChainedElse(x: { a?: string | number }): number {
  if (typeof x.a === "string") {
    return 0;
  } else if (typeof x.a !== "undefined") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  } else {
    return 0;
  }
}

function propOptionalNotUndefined(x: { a?: string }): string {
  if (typeof x.a !== "undefined") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return "";
}

function propOptionalEarlyReturn(x: { a?: number }): number {
  if (typeof x.a === "undefined") {
    return 0;
  }
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x.a;
}

///////////////////////////////////////////////////////////////////////////////
// 4. Nested property paths (`x.a.b`, `x.a.b.c`)
///////////////////////////////////////////////////////////////////////////////

function propNestedTwo(x: { a: { b: string | number } }): string {
  if (typeof x.a.b === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a.b;
  } else {
    return "";
  }
}

function propNestedTwoElse(x: { a: { b: string | number } }): number {
  if (typeof x.a.b === "string") {
    return 0;
  } else {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a.b;
  }
}

function propNestedThree(x: { a: { b: { c: number | boolean } } }): number {
  if (typeof x.a.b.c === "number") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a.b.c;
  } else {
    return 0;
  }
}

function propNestedOptionalLeaf(x: { a: { b?: string } }): string {
  if (typeof x.a.b !== "undefined") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a.b;
  }
  return "";
}

function propNestedAfterNullCheck(x: { a?: { b: string | number } }): string {
  if (x.a !== undefined && typeof x.a.b === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a.b;
  }
  return "";
}

///////////////////////////////////////////////////////////////////////////////
// 5. `this.prop` and nested `this.a.b` inside a class
///////////////////////////////////////////////////////////////////////////////

class Widget {
  handler: (() => number) | string = "";
  label?: string;
  config: { count: number | string } = { count: 0 };

  invoke(): number {
    if (typeof this.handler === "function") {
      // @skjs-expect-error This expression is not callable
      return this.handler();
    } else {
      return 0;
    }
  }

  invokeElse(): string {
    if (typeof this.handler === "function") {
      return "";
    } else {
      // @skjs-expect-error Type of returned value is not assignable to the function's return type
      return this.handler;
    }
  }

  getLabel(): string {
    if (typeof this.label !== "undefined") {
      // @skjs-expect-error Type of returned value is not assignable to the function's return type
      return this.label;
    }
    return "unnamed";
  }

  getCount(): number {
    if (typeof this.config.count === "number") {
      // @skjs-expect-error Type of returned value is not assignable to the function's return type
      return this.config.count;
    } else {
      return 0;
    }
  }
}

///////////////////////////////////////////////////////////////////////////////
// 6. Discriminated unions on property typeof
///////////////////////////////////////////////////////////////////////////////

type TaggedLit = { kind: "a"; v: number } | { kind: 1; w: string };

function propUnionLiteralTag(x: TaggedLit): number {
  if (typeof x.kind === "string") {
    // @skjs-expect-error Property 'v' exists on some but not all members of the union type, so it may be absent
    return x.v;
  } else {
    return 0;
  }
}

function propUnionLiteralTagElse(x: TaggedLit): string {
  if (typeof x.kind === "string") {
    return "";
  } else {
    // @skjs-expect-error Property 'w' exists on some but not all members of the union type, so it may be absent
    return x.w;
  }
}

type TaggedPrim = { kind: string; v: number } | { kind: number; w: string };

function propUnionPrimTag(x: TaggedPrim): number {
  if (typeof x.kind === "string") {
    // @skjs-expect-error Property 'v' exists on some but not all members of the union type, so it may be absent
    return x.v;
  } else {
    return 0;
  }
}

type NestedUnion = { a: { b: "x"; v: number } | { b: 1; w: string } };

function propNestedUnionTag(x: NestedUnion): number {
  if (typeof x.a.b === "string") {
    // @skjs-expect-error Property 'v' exists on some but not all members of the union type, so it may be absent
    return x.a.v;
  } else {
    return 0;
  }
}

///////////////////////////////////////////////////////////////////////////////
// 7. Unknown, generic-constrained, logical expressions, ternary, interfaces
///////////////////////////////////////////////////////////////////////////////

function propUnknownField(x: { a: unknown }): string {
  if (typeof x.a === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return "";
}

function propUnknownFunction(x: { a: unknown }): Function {
  if (typeof x.a === "function") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return () => {};
}

function propGenericConstrained<T extends string | number>(x: {
  a: T;
}): string {
  if (typeof x.a === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return "";
}

function propTernary(x: { a: string | number }): number {
  // @skjs-expect-error Property 'length' does not exist on this type
  return typeof x.a === "number" ? x.a : x.a.length;
}

function propLogicalAnd(x: {
  a: string | number;
  b: boolean | number;
}): number {
  if (typeof x.a === "string" && typeof x.b === "boolean") {
    // @skjs-expect-error A condition is expected to be of type boolean or a type with a single falsy value
    // @skjs-expect-error Property 'length' does not exist on this type
    return x.b ? x.a.length : 0;
  }
  return 0;
}

interface TreeNode {
  val: string | number;
  child?: TreeNode;
}

function propRecursiveInterface(n: TreeNode): string {
  if (n.child !== undefined && typeof n.child.val === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return n.child.val;
  }
  return "";
}

// Optional chaining is safe (does not crash or unsoundly narrow when receiver
// could be nullish).
function propOptionalChainingNoCrash(
  x: { a: string | number } | undefined,
): void {
  if (typeof x?.a === "string") {
    const _v: { a: string | number } | undefined = x;
  }
}

///////////////////////////////////////////////////////////////////////////////
// 8. Negative tests: wrong branch, impossible typeof warning, invalid tag
///////////////////////////////////////////////////////////////////////////////

function propWrongBranch(x: { a: string | number }): number {
  if (typeof x.a === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return 0;
}

function propImpossibleTypeofWarning(x: { a: string }): void {
  // @skjs-expect-warning This comparison is always false because the operand types do not overlap
  if (typeof x.a === "number") {
    const _n: number = 0;
  }
}

function propInvalidTagError(x: { a: string | number }): void {
  // @skjs-expect-error 'array' is not a valid operand for a 'typeof' comparison
  if (typeof x.a === "array") {
    return;
  }
}

///////////////////////////////////////////////////////////////////////////////
// 9. Soundness: mutation, alias writes, side-effecting calls, readonly views
///////////////////////////////////////////////////////////////////////////////

// Direct write to narrowed field invalidates the narrowing.
function soundnessDirectWrite(x: { a: string | number }): string {
  if (typeof x.a === "string") {
    x.a = 42;
    // @ts-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return "";
}

// Direct write to nested leaf invalidates nested narrowing.
function soundnessNestedLeafWrite(x: { a: { b: string | number } }): string {
  if (typeof x.a.b === "string") {
    x.a.b = 42;
    // @ts-expect-error Type of returned value is not assignable to the function's return type
    return x.a.b;
  }
  return "";
}

// Direct write to outer property invalidates nested narrowing.
function soundnessNestedOuterWrite(x: { a: { b: string | number } }): string {
  if (typeof x.a.b === "string") {
    x.a = { b: 42 };
    // @ts-expect-error Type of returned value is not assignable to the function's return type
    return x.a.b;
  }
  return "";
}

// Write through an alias invalidates the narrowed field.
function soundnessAliasWrite(x: { a: string | number }): string {
  const alias = x;
  if (typeof x.a === "string") {
    alias.a = 42;
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return "";
}

// Write through a nested alias invalidates the narrowed nested field.
function soundnessNestedAliasWrite(x: { a: { b: string | number } }): string {
  const inner = x.a;
  if (typeof x.a.b === "string") {
    inner.b = 42;
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a.b;
  }
  return "";
}

// Arbitrary side-effecting call invalidates mutable property narrowing.
function soundnessSideEffect(x: { a: string | number }): string {
  if (typeof x.a === "string") {
    sideEffect();
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return "";
}

// Arbitrary side-effecting call invalidates nested property narrowing.
function soundnessNestedSideEffect(x: { a: { b: string | number } }): string {
  if (typeof x.a.b === "string") {
    sideEffect();
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a.b;
  }
  return "";
}

// Side-effecting call invalidates `this.prop` narrowing inside a class method.
class SoundnessWidget {
  prop: string | number = "";
  check(): string {
    if (typeof this.prop === "string") {
      sideEffect();
      // @skjs-expect-error Type of returned value is not assignable to the function's return type
      return this.prop;
    }
    return "";
  }
}

// Readonly view can still be aliased by a mutable view: a write to the mutable
// alias invalidates the readonly view's narrowing (same as `y.a !== null`).
function soundnessReadonlyViewMutatedViaAlias(x: {
  a: string | number;
}): string {
  const ro: { readonly a: string | number } = x;
  if (typeof ro.a === "string") {
    x.a = 42;
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return ro.a;
  }
  return "";
}

// Readonly field narrows normally when no write or call intervenes.
function soundnessReadonlyNoEffect(x: { readonly a: string | number }): string {
  if (typeof x.a === "string") {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return "";
}

// Stale read across a side effect inside the condition itself must not narrow.
function soundnessEffectInCondition(
  x: { a: string | number },
  mutate: () => boolean,
): string {
  if (typeof x.a === "string" && mutate()) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return x.a;
  }
  return "";
}

// Narrowed object cannot be aliased to a permanently-narrow type contract.
function soundnessNarrowAliasContract(x: { a: string | number }): string {
  if (typeof x.a === "string") {
    // @ts-expect-error Type of value is not assignable to the variable's type annotation
    const y: { readonly a: string } = x;
    x.a = 42;
    return y.a;
  }
  return "";
}
