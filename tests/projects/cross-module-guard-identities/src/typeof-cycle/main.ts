import { helper } from "./valB.js";
import { b } from "./circB.js";

// Acyclic cross-module `typeof` chain visiting two distinct `const val`
// declarations: main.ts's `val` -> valB.ts's `helper` -> valA.ts's `val`.
// `tsc --strict` accepts this with zero errors.
export const val: typeof helper = helper;
export const check: typeof val = 1;

// True circular type alias through two distinct same-named `const v`
// declarations across modules: main.R = typeof main.v -> circB.b -> circA.v: R.
// `tsc --strict` reports TS2456 ("Type alias 'R' circularly references itself").
declare const v: typeof b;
// @ts-expect-error Type alias 'R' circularly references itself
export type R = typeof v;
