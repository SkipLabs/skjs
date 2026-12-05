// Circular side-effect imports must resolve cleanly without looping.
import "./cycle-a.js";

export const cycleB: number = 2;
