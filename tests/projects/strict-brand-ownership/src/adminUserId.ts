import type { RoleBrand } from "./brand";
import type { UserId } from "./userId";

// Pattern D: layered brands extending an imported branded type.
export type AdminUserId = UserId & { readonly __admin: true };
export type RoleAdminId = RoleBrand<UserId, "Admin">;

// Adding only the brand owned by this file on top of an existing UserId:
// allowed even with strictBrandOwnership enabled.
export function promoteToAdmin(u: UserId): AdminUserId {
  return u as AdminUserId;
}

export function promoteToRoleAdmin(u: UserId): RoleAdminId {
  return u as RoleAdminId;
}

// Forging both UserId and the local admin brand from a plain string is
// rejected under strictBrandOwnership because UserId is owned by userId.ts.
export function forgeAdminFromRaw(s: string): AdminUserId {
  // @skjs-expect-error Cannot cast to branded type 'AdminUserId' outside its defining file
  return s as AdminUserId;
}

export function forgeRoleAdminFromRaw(s: string): RoleAdminId {
  // @skjs-expect-error Cannot cast to branded type 'RoleAdminId' outside its defining file
  return s as RoleAdminId;
}
