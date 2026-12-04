// Object type literals currently silently overwrite duplicate properties
// (instead of reporting TS2300 / TS2717 like interfaces already do) and allow
// mixing mapped types with other members (instead of TS7061) (SkipLabs/skjs#76).

declare const symA: unique symbol;

// 1. Conflicting duplicate named properties silently drop the first type.
type DupConflict = { a: string; a: number };
function testDupConflict(x: DupConflict): void {
  __SKJS_show_expanded(x, "{ a: number; }");
}

// 2. Identical duplicate named properties are currently accepted (tsc TS2300).
type DupSame = { a: number; a: number };
function testDupSame(x: DupSame): number {
  return x.a;
}

// 3. Duplicate named properties with differing modifiers silently overwrite.
type DupModifiers = { readonly a: number; a: number };
function testDupModifiers(x: DupModifiers): void {
  x.a = 2;
}

// 4. Conflicting duplicate symbol properties silently drop the first type.
type DupSymConflict = { [symA]: string; [symA]: number };
function testDupSymConflict(x: DupSymConflict): number {
  return x[symA];
}

// 5. Identical duplicate symbol properties remain valid (matching tsc).
type DupSymSame = { [symA]: number; [symA]: number };
function testDupSymSame(x: DupSymSame): number {
  return x[symA];
}

// 6. Method colliding with a property silently drops the method.
type MethodThenProp = { m(): void; m: number };
function testMethodThenProp(x: MethodThenProp): number {
  return x.m;
}

// 7. Overloaded methods remain valid.
type OverloadedMethods = { m(x: string): number; m(x: number): string };
function testOverloadedMethods(x: OverloadedMethods): [number, string] {
  return [x.m("a"), x.m(1)];
}
