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
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  // @skjs-expect-error-line2 Type 'ambient constant "Shared" without a type annotation#2'
  // @skjs-expect-error-line3 is not assignable to type 'ambient constant "Shared" without a type annotation#1'
  const x: typeof SharedA = SharedB;
  const _x = x;
}

// Implicit ambient `export const Implicit;` in a `.d.ts` file is also opaque.
function implicitDtsOpaque(): unknown {
  const x: typeof Implicit = Implicit;
  return x;
}

function implicitDtsIntoNumber(): number {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  // @skjs-expect-error-line2 Type 'ambient constant "Implicit" without a type annotation'
  // @skjs-expect-error-line3 is not assignable to type 'number'
  return Implicit;
}
