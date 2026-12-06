import type { Brand } from "./brand";
import type {
  DirectUserId,
  MaybeUserId,
  SymUserId,
  TwoLevelId,
  UserId,
} from "./userId";
import { makeDirectUserId, makeUserId } from "./userId";
import type { AdminUserId, RoleAdminId } from "./adminUserId";
import { promoteToAdmin } from "./adminUserId";
import type { UserId as BarrelUserId } from "./barrel";

// --- Valid consumer usage (always allowed) ---

export function useSmartConstructors(s: string): AdminUserId {
  const uid = makeUserId(s);
  const _direct: DirectUserId = makeDirectUserId(s);
  return promoteToAdmin(uid);
}

// Upcasts and identity casts add zero brands (source <: target): always allowed.
export function upcastAndIdentity(
  uid: UserId,
  admin: AdminUserId,
  roleAdmin: RoleAdminId,
): string {
  // @skjs-expect-warning This assertion is unnecessary since it does not change the type of the expression
  const same: UserId = uid as UserId;
  const widened: UserId = admin as UserId;
  const widenedRole: UserId = roleAdmin as UserId;
  const nullable: UserId | null = uid as UserId | null;
  const maybe: MaybeUserId = uid as MaybeUserId;
  const plain: string = same as string;
  if (nullable === null || maybe === null) {
    return plain;
  }
  return widened + widenedRole + plain;
}

// Same-file local and inline brands are owned by this file: always allowed.
type LocalId = string & { readonly __localId: "Local" };

export function useLocalBrands(s: string): LocalId {
  const _inline = s as string & { readonly __inlineLocal: true };
  return s as LocalId;
}

// --- Cross-file brand forgery (rejected under strictBrandOwnership, SKJS2089) ---

export function forgeDirect(s: string): DirectUserId {
  // @skjs-expect-error Cannot cast to branded type 'DirectUserId' outside its defining file
  return s as DirectUserId;
}

export function forgeSymbol(s: string): SymUserId {
  // @skjs-expect-error Cannot cast to branded type 'SymUserId' outside its defining file
  return s as SymUserId;
}

export function forgeGenericHelper(s: string): UserId {
  // @skjs-expect-error Cannot cast to branded type 'UserId' outside its defining file
  return s as UserId;
}

export function forgeTwoLevel(s: string): TwoLevelId {
  // @skjs-expect-error Cannot cast to branded type 'TwoLevelId' outside its defining file
  return s as TwoLevelId;
}

export function forgeMaybeAlias(s: string): MaybeUserId {
  // @skjs-expect-error Cannot cast to branded type 'MaybeUserId' outside its defining file
  return s as MaybeUserId;
}

export function forgeUnionTarget(s: string): UserId | null {
  // @skjs-expect-error Cannot cast to branded type 'null | UserId' outside its defining file
  return s as UserId | null;
}

export function forgeViaBarrel(s: string): BarrelUserId {
  // @skjs-expect-error Cannot cast to branded type 'BarrelUserId' outside its defining file
  return s as BarrelUserId;
}

// Bypass attempt: local pass-through alias to an imported branded type.
type LocalCopy = UserId;

export function forgeViaLocalAlias(s: string): UserId {
  // @skjs-expect-error Cannot cast to branded type 'LocalCopy' outside its defining file
  return s as LocalCopy;
}

// Bypass attempt: local generic identity wrapper around an imported branded type.
type Id<T> = T;
type WrappedCopy = Id<UserId>;

export function forgeViaIdentityWrapper(s: string): UserId {
  // @skjs-expect-error Cannot cast to branded type 'WrappedCopy' outside its defining file
  return s as WrappedCopy;
}

// Bypass attempt: local generic alias that ignores its parameter and returns an imported brand.
type IgnoreParam<T> = UserId;
type IgnoredCopy = IgnoreParam<string>;

export function forgeViaIgnoringWrapper(s: string): UserId {
  // @skjs-expect-error Cannot cast to branded type 'IgnoredCopy' outside its defining file
  return s as IgnoredCopy;
}

// Bypass attempt: inline generic Brand<...> cast without a local type alias declaration.
export function forgeInlineGenericHelper(s: string): UserId {
  // @skjs-expect-error Cannot cast to branded type 'Brand<string, "UserId">' outside its defining file
  return s as Brand<string, "UserId">;
}

// Bypass attempt: adding a foreign layered brand even when already holding UserId.
export function forgeForeignLayer(u: UserId): AdminUserId {
  // @skjs-expect-error Cannot cast to branded type 'AdminUserId' outside its defining file
  return u as AdminUserId;
}

// --- Unsound casts: must still report SKJS2003 (not SKJS2089) ---

export function unsoundUnderlyingMismatch(n: number): UserId {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return n as UserId;
}

export function unsoundCrossBrand(d: DirectUserId): UserId {
  // @skjs-expect-error This 'as' cast is unsound: the source type is not assignable to the target type
  return d as UserId;
}
