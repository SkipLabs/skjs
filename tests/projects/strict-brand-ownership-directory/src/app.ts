import type { Brand } from "./lib/brand";
import type { UserId } from "./user/types";
import { parseUserId } from "./user/parse";

// Valid consumer usage & upcasts: always allowed.
export function useUserId(s: string): string {
  const uid = parseUserId(s);
  const same: UserId = uid as UserId;
  return same as string;
}

// Parent directory forgery & bypass attempts (currently pinned as allowed;
// rejected once "directory" mode is implemented).
export function forgeInParentDir(s: string): UserId {
  return s as UserId;
}

type LocalCopy = UserId;
export function forgeViaLocalAliasInParentDir(s: string): UserId {
  return s as LocalCopy;
}

export function forgeInlineGenericInParentDir(s: string): UserId {
  return s as Brand<string, "UserId">;
}
