// Same-key brand intersection (follow-up to #630):
// 1. Disjoint payloads on the same brand key (e.g. `UserId & OrderId`) collapse
//    to `never` in type construction, preventing forging a dual-branded value.
// 2. Compatible payloads on the same brand key (e.g. type-fest multi-tag
//    `Tagged<string, "A"> & Tagged<string, "B">`) intersect their payloads so
//    the result is assignable to `Tagged<string, "A" | "B">`.
// 3. Equality narrowing (`if (u === o)`) must NOT collapse `u` to `never`,
//    since distinct phantom brands can denote equal runtime primitives.

type UserId = string & { readonly __brand: "UserId" };
type OrderId = string & { readonly __brand: "OrderId" };
type Brand<T extends string, K extends string> = T & { readonly __brand: K };

type Both = UserId & OrderId;
type DirectConflict = UserId & { readonly __brand: "OrderId" };
type GenericConflict = Brand<UserId, "OrderId">;

// Pinned before fix: `UserId & OrderId` was inhabited with two brand entries,
// allowing `"x" as Both` and rejecting `Both <: never`.
function forgeBoth(): Both {
  return "x" as Both;
}

function bothIsNever(x: Both): never {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function directConflictIsNever(x: DirectConflict): never {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

function genericConflictIsNever(x: GenericConflict): never {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Multi-tag intersection: compatible payloads on the same brand key merge.
declare const tagSym: unique symbol;
type MultiTag<T extends string, K extends string> = T & {
  readonly [tagSym]: { readonly [P in K]: true };
};
type TagA = MultiTag<string, "A">;
type TagB = MultiTag<string, "B">;
type TagAB = TagA & TagB;

// Pinned before fix: TagA & TagB kept two separate brand entries instead of
// intersecting `{ A: true }` & `{ B: true }` into `{ A: true; B: true }`.
function multiTagSubCombined(x: TagAB): MultiTag<string, "A" | "B"> {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return x;
}

// Distinct brand keys still compose normally (not contradictory).
type AdminUserId = UserId & { readonly __admin: true };
function distinctKeysCompose(u: UserId): AdminUserId {
  return u as AdminUserId;
}

// Soundness guard: equality narrowing on two differently-branded strings must
// NOT collapse to `never` (at runtime `"42" === "42"` is true!).
function equalityNarrowingNotNever(u: UserId, o: OrderId): number {
  if (u === o) {
    // @skjs-expect-error Type of returned value is not assignable to the function's return type
    return u;
  }
  return 0;
}

// Equality narrowing still allows treating `u` as either `UserId` or `OrderId`.
function equalityNarrowingAllowsBoth(u: UserId, o: OrderId): [UserId, OrderId] {
  if (u === o) {
    return [u, u];
  }
  return [u, o];
}

// Type-predicate narrowing on a union of disjoint branded primitives still works.
declare function isUserId(x: UserId | OrderId): x is UserId;
function predicateOnBrandedUnion(x: UserId | OrderId): UserId {
  if (isUserId(x)) {
    return x;
  }
  const _o: OrderId = x;
  return "fallback" as UserId;
}
