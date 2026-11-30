import type { DirectUserId, UserId } from "./userId";

export type { DirectUserId, UserId };

// Re-exporting a branded type does not grant ownership to the barrel file:
// currently allowed (pinned); rejected once strictBrandOwnership is enforced.
export function forgeInBarrel(s: string): UserId {
  return s as UserId;
}
