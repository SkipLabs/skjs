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

// Forging both UserId and the local admin brand from a plain string:
// currently allowed (pinned); rejected once strictBrandOwnership is enforced.
export function forgeAdminFromRaw(s: string): AdminUserId {
  return s as AdminUserId;
}

export function forgeRoleAdminFromRaw(s: string): RoleAdminId {
  return s as RoleAdminId;
}
