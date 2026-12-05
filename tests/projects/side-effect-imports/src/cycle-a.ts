// Circular side-effect imports must resolve cleanly without looping.
import "./cycle-b.js";

export const cycleA: number = 1;
