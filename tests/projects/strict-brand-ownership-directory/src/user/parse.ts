import type { DirectUserId, SymUserId, UserId } from "./types";

// Sibling file in the same directory as types.ts: allowed in "directory" mode.
export function parseDirectUserId(s: string): DirectUserId {
  return s as DirectUserId;
}

export function parseSymUserId(s: string): SymUserId {
  return s as SymUserId;
}

export function parseUserId(s: string): UserId {
  return s as UserId;
}
