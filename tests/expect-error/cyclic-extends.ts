// Cyclic `extends` hierarchies must report TS2506 rather than recursing
// without bound, while diamond inheritance remains accepted.

// @skjs-expect-error This class is referenced directly or indirectly in its own base class
interface CycleIfaceA extends CycleIfaceB {
  a: number;
}
// @skjs-expect-error This class is referenced directly or indirectly in its own base class
interface CycleIfaceB extends CycleIfaceA {
  b: string;
}

function useCyclicIface(x: CycleIfaceA): number {
  return x.a;
}

// @skjs-expect-error This class is referenced directly or indirectly in its own base class
class CycleClassA extends CycleClassB {
  a: number = 1;
}
// @skjs-expect-error This class is referenced directly or indirectly in its own base class
class CycleClassB extends CycleClassA {
  b: string = "x";
}

function useCyclicClass(x: CycleClassA): number {
  return x.a;
}

// Diamond inheritance must stay accepted (not mistaken for an ancestor cycle).
interface Base {
  base: number;
}
interface Left extends Base {
  left: number;
}
interface Right extends Base {
  right: number;
}
interface Diamond extends Left, Right {
  own: number;
}

function sumDiamond(d: Diamond): number {
  return d.base + d.left + d.right + d.own;
}
