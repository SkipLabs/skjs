import type { Box } from "./b.js";
import type { A } from "./cycleA.js";

// Two distinct modules each export `type Box<T = ...>`, with b.ts's default
// referencing a.ts's `Box`. No cycle exists; `tsc --strict` accepts this.
// @skjs-expect-error Type instantiation is excessively deep and possibly infinite
export function useBox(x: Box): number {
  return x.b.a;
}

// A true mutual default cycle across modules must still report TS2589.
// @skjs-expect-error Type instantiation is excessively deep and possibly infinite
export function useCycle(x: A): void {}
