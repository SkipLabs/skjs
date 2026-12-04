import type { Brand } from "../lib/brand";

export type DirectUserId = string & { readonly __brand: "DirectUserId" };

declare const userIdSym: unique symbol;
export type SymUserId = string & { readonly [userIdSym]: true };

export type UserId = Brand<string, "UserId">;
