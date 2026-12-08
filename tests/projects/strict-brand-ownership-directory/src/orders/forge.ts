import type { DirectUserId, SymUserId, UserId } from "../user/types";

// Sibling directory: rejected in "directory" mode.
export function forgeDirectInSiblingDir(s: string): DirectUserId {
  // @skjs-expect-error Cannot cast to branded type 'DirectUserId' outside its defining directory
  return s as DirectUserId;
}

export function forgeSymInSiblingDir(s: string): SymUserId {
  // @skjs-expect-error Cannot cast to branded type 'SymUserId' outside its defining directory
  return s as SymUserId;
}

export function forgeGenericInSiblingDir(s: string): UserId {
  // @skjs-expect-error Cannot cast to branded type 'UserId' outside its defining directory
  return s as UserId;
}
