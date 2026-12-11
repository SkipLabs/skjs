import { CycleA } from "./cycleA.js";

// @skjs-expect-error This class is referenced directly or indirectly in its own base class
export class CycleB extends CycleA {
  b: string = "x";
}
