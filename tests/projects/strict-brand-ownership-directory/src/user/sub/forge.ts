import type { UserId } from "../types";

// Subdirectory of the defining directory: NOT the same directory.
// Currently allowed (pinned); rejected once "directory" mode is implemented.
export function forgeInSubdir(s: string): UserId {
  return s as UserId;
}
