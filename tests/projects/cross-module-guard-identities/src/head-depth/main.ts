import type { Box as Chain1 } from "./chain1.js";
import type { AliasA, AliasB } from "./reexport.js";

// Finite 14-level chain of distinct generic interfaces across modules, each
// importing the next under the same local alias `N`. No declaration is ever
// revisited, so tsc --strict accepts this.
// @skjs-expect-error Type instantiation is excessively deep and possibly infinite
export function deepFiniteSameAliasChain(x: Chain1<1>): Chain1<number> {
  return x;
}

// Growing mutually-recursive aliases report TS2589 even when accessed through
// renamed re-export aliases across modules, anchored on the checked definition
// rather than leaking a foreign-file primary error position.
// @skjs-expect-error Type instantiation is excessively deep and possibly infinite
export function useMutual(x: AliasA<string>): AliasB<string> {
  return x;
}
