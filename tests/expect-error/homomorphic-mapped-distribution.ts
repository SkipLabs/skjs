// Homomorphic mapped types `{ [P in keyof T (as ...)?]: V }` where `T` is a
// bound type parameter distribute over unions and pass unbranded primitives /
// null / undefined / void through unchanged, matching TypeScript (SkipLabs/skjs#76).

type MyPartial<T> = { [P in keyof T]?: T[P] };
type MyReadonly<T> = { readonly [P in keyof T]: T[P] };
type MyRequired<T> = { [P in keyof T]-?: T[P] };
type PrefixKeys<T> = { [P in keyof T as `k_${P & string}`]: T[P] };

// 1. Discriminated union of objects distributes cleanly, preserving each
//    branch's fields and readonly modifiers.
type Event = { kind: "a"; x: number } | { kind: "b"; y: string };
type RoEvent = MyReadonly<Event>;

function testDiscriminatedUnion(e: RoEvent): number | string {
  if (e.kind === "a") {
    return e.x;
  } else {
    return e.y;
  }
}

function testDiscriminatedUnionReadonly(e: RoEvent): void {
  if (e.kind === "a") {
    // @skjs-expect-error Type is not assignable to the assignment target's type
    e.x = 42;
  }
}

// 2. Disjoint union of interfaces distributes cleanly: `MyRequired<IfaceA | IfaceB>`
//    is `{ a: number } | { b: string }`, not `{}`.
interface IfaceA {
  a?: number;
}
interface IfaceB {
  b?: string;
}
type ReqIfaceUnion = MyRequired<IfaceA | IfaceB>;

function testInterfaceUnionAccept(): [ReqIfaceUnion, ReqIfaceUnion] {
  return [{ a: 1 }, { b: "ok" }];
}

function testInterfaceUnionRejectEmpty(): ReqIfaceUnion {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

// 3. Object | null distributes cleanly to `{ a?: number } | null`.
type PartialNullable = MyPartial<{ a: number } | null>;

function testNullableObjectAccept(flag: boolean): PartialNullable {
  return flag ? { a: 1 } : null;
}

function testNullableObjectRejectNonNull(x: PartialNullable): { a?: number } {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// 4. Unbranded primitives / null / undefined / void pass through unchanged.
type PartStr = MyPartial<string>;
type PartLit = MyPartial<"hello">;
type PartNull = MyPartial<null>;
type PartUndef = MyPartial<undefined>;
type PartVoid = MyPartial<void>;

function testUnitPrimitives(n: PartNull, u: PartUndef, v: PartVoid): void {
  __SKJS_show_expanded(n, "null");
  __SKJS_show_expanded(u, "undefined");
  __SKJS_show_expanded(v, "void");
}

function testStringPrimitive(s: PartStr): string {
  const ok: PartStr = "hello";
  void ok;
  return s;
}

function testStringPrimitiveRejectObj(): PartStr {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

function testLiteralPrimitive(l: PartLit): "hello" {
  const ok: PartLit = "hello";
  void ok;
  return l;
}

// 5. Mixed union (tuple | object | string | null) distributes each branch
//    according to its kind.
type RoMixed = MyReadonly<[number, string] | { a: boolean } | string | null>;

function testMixedUnion(
  m: RoMixed,
): readonly [number, string] | { readonly a: boolean } | string | null {
  const fromTuple: RoMixed = [1, "a"];
  const fromObj: RoMixed = { a: true };
  const fromStr: RoMixed = "hi";
  const fromNull: RoMixed = null;
  void fromTuple;
  void fromObj;
  void fromStr;
  void fromNull;
  return m;
}

// 6. Intersection distributed over a union: `({ a: number } | { b: string }) & { c: boolean }`.
type PartInterUnion = MyPartial<
  ({ a: number } | { b: string }) & { c: boolean }
>;

function testInterUnion(
  x: PartInterUnion,
): { a?: number; c?: boolean } | { b?: string; c?: boolean } {
  return x;
}

// 7. Homomorphic mapped type with `as` key remapping distributes over unions
//    and passes primitives through unchanged.
type PrefUnion = PrefixKeys<{ a: number } | { b: string }>;
type PrefStr = PrefixKeys<string>;

function testAsClauseDistribution(
  u: PrefUnion,
  s: PrefStr,
): [{ k_a: number } | { k_b: string }, string] {
  const okStr: PrefStr = "hi";
  void okStr;
  return [u, s];
}

function testAsClauseRejectEmpty(): PrefUnion {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

// 8. Non-homomorphic concrete `keyof (A | B)` must NOT distribute (stays `{}`).
type NonHomConcrete = {
  readonly [P in keyof ({ a: number } | { b: string })]: number;
};

function testNonHomomorphicConcrete(x: NonHomConcrete): void {
  __SKJS_show_expanded(x, "{}");
}

// 9. `MyPartial<unknown>` stays `{}`.
type PartUnknown = MyPartial<unknown>;
function testUnknown(x: PartUnknown): void {
  __SKJS_show_expanded(x, "{}");
}
