import type { AliasA, AliasB } from "./reexport.js";

// Growing mutually-recursive aliases report TS2589 even when accessed through
// renamed re-export aliases across modules, anchored on the checked definition
// rather than leaking a foreign-file primary error position.
// @skjs-expect-error Type instantiation is excessively deep and possibly infinite
export function useMutual(x: AliasA<string>): AliasB<string> {
  return x;
}
