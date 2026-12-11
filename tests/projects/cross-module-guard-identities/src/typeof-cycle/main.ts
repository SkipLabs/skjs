import { helper } from "./valB.js";
import { b } from "./circB.js";

// Acyclic cross-module `typeof` chain visiting two distinct `const val`
// declarations: main.ts's `val` -> valB.ts's `helper` -> valA.ts's `val`.
// `tsc --strict` accepts this with zero errors.
export const val: typeof helper = helper;
// @skjs-expect-error 'val' is referenced directly or indirectly in its own type annotation
// @skjs-expect-error Type of initializer is not assignable to the declared type annotation
export const check: typeof val = 1;

// True circular type alias through two distinct same-named `const v`
// declarations across modules: main.R = typeof main.v -> circB.b -> circA.v: R.
// `tsc --strict` reports TS2456 ("Type alias 'R' circularly references itself").
// @skjs-expect-error 'v' is referenced directly or indirectly in its own type annotation
declare const v: typeof b;
// @skjs-expect-error 'v' is referenced directly or indirectly in its own type annotation
export type R = typeof v;
