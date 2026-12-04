import type { UserId } from "../types";

// Subdirectory of the defining directory: NOT the same directory.
export function forgeInSubdir(s: string): UserId {
  // @skjs-expect-error Cannot cast to branded type 'UserId' outside its defining directory
  return s as UserId;
}
