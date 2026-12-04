// Shared generic brand helpers (Pattern B).
declare const __brand: unique symbol;
declare const __role: unique symbol;

export type Brand<T, K extends string> = T & { readonly [__brand]: K };
export type RoleBrand<T, R extends string> = T & { readonly [__role]: R };
export type StringBrand<K extends string> = Brand<string, K>;

// Generic constructor inside the helper module itself: always allowed because
// the brand property is declared in this file.
export function makeStringBrand<K extends string>(x: string): Brand<string, K> {
  return x as Brand<string, K>;
}
