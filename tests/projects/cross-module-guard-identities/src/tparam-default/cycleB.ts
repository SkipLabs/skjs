import type { A } from "./cycleA.js";

export type B<T = A> = { b: T };
