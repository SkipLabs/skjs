import type { DirectUserId, UserId } from "./userId";

export type { DirectUserId, UserId };

// Re-exporting a branded type does not grant ownership to the barrel file.
export function forgeInBarrel(s: string): UserId {
  // @skjs-expect-error Cannot cast to branded type 'UserId' outside its defining file
  return s as UserId;
}
