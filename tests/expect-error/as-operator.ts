// Test partial support for the TypeScript `as` operator.
//
// SKJS accepts `e as T` only when its stable source type is a subtype of
// `T`: object aliases cannot rely on temporary field refinements. Other
// shapes — downcasts, sideways casts,
// boundary casts from `unknown`, branded nominal types — are flagged but
// typechecking continues with the target type `T` so the user gets a single
// clear error per unsound cast instead of cascading failures.

///////////////////////////////////////////////////////////////////////////////
// Sound upcasts (accepted, no error)
///////////////////////////////////////////////////////////////////////////////

// Literal widened to its base primitive
function testLiteralToPrimitive(): void {
  const s: string = "foo" as string;
}

// Subclass-ish object widened to a supertype shape
type Animal = { name: string };
type Dog = { name: string; breed: string };
function testObjectUpcast(d: Dog): Animal {
  return d as Animal;
}

// Identity cast after narrowing: x is already `string` in the else branch
function testIdentityAfterNarrowing(x: number | string): number {
  if (typeof x === "number") {
    return x;
  } else {
    // @skjs-expect-warning This assertion is unnecessary since it does not change the type of the expression
    return (x as string).length;
  }
}

// Widening an array literal from ("a"|"b")[] to string[]
function testArrayLiteralWidening(): string[] {
  return ["a", "b"] as string[];
}

///////////////////////////////////////////////////////////////////////////////
// Unsound casts (error reported, but typing continues with the target type)
///////////////////////////////////////////////////////////////////////////////

// Downcast from `unknown`: unknown is NOT a subtype of number
function testDowncastFromUnknown(u: unknown): void {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  const n: number = u as number;
  // Typing continues: `n` is `number`, so arithmetic works
  const doubled: number = n * 2;
}

// Sideways primitive cast: number and string are unrelated
function testSidewaysPrimitive(): void {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  const s: string = 42 as string;
  // Typing continues: `s` is `string`, so `.length` works
  const len: number = s.length;
}

// Union not fully covered by the target type
function testUnionNotSubtype(x: number[] | { a: number }): number[] {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return x as number[];
}

// Double-cast escape hatch: first half is sound (number <: unknown), second
// half is unsound (unknown </: string). Only the second `as` is flagged.
function testDoubleCastEscape(): void {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  const s: string = 1 as unknown as string;
  const len: number = s.length;
}

function castAliasContract(x: { value: number | null }): number {
  if (x.value === null) return 0;
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  const alias = x as { readonly value: number };
  x.value = null;
  return alias.value;
}

function castScalarSnapshot(x: { value: number | null }): number {
  if (x.value === null) return 0;
  // @skjs-expect-warning This assertion is unnecessary since it does not change the type of the expression
  const value = x.value as number;
  x.value = null;
  return value;
}
