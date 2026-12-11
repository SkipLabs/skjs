import { Box } from "./b.js";

// Keying visitedClasses on TypeDefinitionIdentity ensures a class extending
// an imported same-named base class from another module is accepted.
export function useBox(b: Box): number {
  return b.a + b.b.length;
}
