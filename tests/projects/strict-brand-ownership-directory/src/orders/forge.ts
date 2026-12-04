import type { DirectUserId, SymUserId, UserId } from "../user/types";

// Sibling directory: rejected in "directory" mode (currently pinned as allowed).
export function forgeDirectInSiblingDir(s: string): DirectUserId {
  return s as DirectUserId;
}

export function forgeSymInSiblingDir(s: string): SymUserId {
  return s as SymUserId;
}

export function forgeGenericInSiblingDir(s: string): UserId {
  return s as UserId;
}
