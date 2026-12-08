// A side-effect import between overload signatures breaks contiguity (TS2391).
// @ts-expect-error Function implementation is missing or not immediately following the declaration
function over(x: number): number;
import "./side-effect.js";
function over(x: number): number {
  return x;
}
