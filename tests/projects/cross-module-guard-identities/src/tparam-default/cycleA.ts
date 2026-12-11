import type { B } from "./cycleB.js";

export type A<T = B> = { a: T };
