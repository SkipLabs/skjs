import { CycleB } from "./cycleB.js";

// @skjs-expect-error This class is referenced directly or indirectly in its own base class
export class CycleA extends CycleB {
  a: number = 1;
}
