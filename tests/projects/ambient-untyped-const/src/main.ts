// Cross-module identity of ambient untyped constants.
import { Shared as SharedA } from "./a.js";
import { Shared as SharedA2 } from "./a.js";
import { Shared as SharedB } from "./b.js";
import { Implicit } from "./stub.js";

// Same declaration imported under two aliases has the same symbolic type.
function sameDeclaration(): void {
  const x: typeof SharedA = SharedA2;
  const _x = x;
}

// Distinct declarations with the same name in different modules are
// incompatible.
function distinctModules(): void {
  // FIXME: should reject assigning SharedB (from b.ts) to typeof SharedA (from a.ts)
  const x: typeof SharedA = SharedB;
  const _x = x;
}

// Implicit ambient `export const Implicit;` in a `.d.ts` file is also opaque.
function implicitDtsOpaque(): unknown {
  const x: typeof Implicit = Implicit;
  return x;
}

function implicitDtsIntoNumber(): number {
  // FIXME: should reject assigning opaque .d.ts constant to number
  return Implicit;
}
