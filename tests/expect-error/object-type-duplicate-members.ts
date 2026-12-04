// Object type literals reject duplicate property declarations (TS2300 / TS2717)
// rather than silently overwriting the earlier property (SkipLabs/skjs#76).

declare const symA: unique symbol;

// 1. Conflicting duplicate named properties are rejected (TS2300).
// @skjs-expect-error Duplicate identifier 'a'.
type DupConflict = { a: string; a: number };

// 2. Identical duplicate named properties are also rejected (TS2300).
// @skjs-expect-error Duplicate identifier 'a'.
type DupSame = { a: number; a: number };

// 3. Duplicate named properties with differing modifiers are rejected (TS2300).
// @skjs-expect-error Duplicate identifier 'a'.
type DupModifiers = { readonly a: number; a: number };

// 4. Conflicting duplicate symbol properties are rejected (TS2717).
// @skjs-expect-error Subsequent property declarations must have the same type. Property '[typeof symA]' must be of type 'string', but here has type 'number'.
type DupSymConflict = { [symA]: string; [symA]: number };

// 5. Identical duplicate symbol properties remain valid (matching tsc).
type DupSymSame = { [symA]: number; [symA]: number };
function testDupSymSame(x: DupSymSame): number {
  return x[symA];
}

// 6. Method colliding with a property is rejected (TS2717).
// @skjs-expect-error Subsequent property declarations must have the same type. Property 'm' must be of type '(this: <shape>) => void', but here has type 'number'.
type MethodThenProp = { m(): void; m: number };

// 7. Overloaded methods remain valid.
type OverloadedMethods = { m(x: string): number; m(x: number): string };
function testOverloadedMethods(x: OverloadedMethods): [number, string] {
  return [x.m("a"), x.m(1)];
}
