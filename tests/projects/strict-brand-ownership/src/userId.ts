import type { Brand, StringBrand } from "./brand";

// Pattern A: direct structural brand and private unique-symbol brand.
export type DirectUserId = string & { readonly __brand: "DirectUserId" };

declare const userIdSym: unique symbol;
export type SymUserId = string & { readonly [userIdSym]: true };

// Pattern B: specialized from shared generic helpers.
export type UserId = Brand<string, "UserId">;
export type TwoLevelId = StringBrand<"TwoLevel">;
export type MaybeUserId = UserId | null;

// Smart constructors inside the owning file: all allowed even with
// strictBrandOwnership enabled.
export function makeDirectUserId(s: string): DirectUserId {
  return s as DirectUserId;
}

export function makeSymUserId(s: string): SymUserId {
  return s as SymUserId;
}

export function makeUserId(s: string): UserId {
  return s as UserId;
}

export function makeTwoLevelId(s: string): TwoLevelId {
  return s as TwoLevelId;
}

export function makeMaybeUserId(s: string): MaybeUserId {
  return s as MaybeUserId;
}

export function makeUserIdOrNull(s: string): UserId | null {
  return s as UserId | null;
}

// Regression: referencing Brand<string, "UserId"> before casting to UserId
// must still recognize userId.ts as the owner of UserId (no cache poisoning).
export function makeUserIdAfterRawBrandRef(
  _existing: Brand<string, "UserId">,
  s: string,
): UserId {
  return s as UserId;
}
