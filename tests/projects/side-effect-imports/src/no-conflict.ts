// Side-effect import alongside a same-named local declaration and named import
// triggers no TS2440 conflict, and consecutive imports without semicolons parse.
// prettier-ignore
import "./side-effect.js"
// prettier-ignore
import "for-tests"
import { sideEffectLoaded as loaded } from "./side-effect.js";

const sideEffectLoaded: number = 42;

function useBoth(): [number, boolean] {
  return [sideEffectLoaded, loaded];
}
