// Default import named `type` combined with named imports.
import type, { extra } from "./default-dep.js";

function useBoth(): [number, string] {
  return [type, extra];
}
