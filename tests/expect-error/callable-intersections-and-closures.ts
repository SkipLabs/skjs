///////////////////////////////////////////////////////////////////////////////
// Tests for callable/constructable intersections and per-overload closure
// contextual typing.
///////////////////////////////////////////////////////////////////////////////

// ---------------------------------------------------------------------------
// 1. Calls and `new` through callable/constructable intersections (A & B)
// ---------------------------------------------------------------------------

type CallA = (x: string) => number;
type CallB = (x: number) => string;
type CallAB = CallA & CallB;

function useCallInter(f: CallAB): void {
  const n: number = f("hi");
  const s: string = f(42);
  // @ts-expect-error No overload matches this call
  const bad = f(true);
}

type NewA = new (x: string) => { a: string };
type NewB = new (x: number) => { b: number };
type NewAB = NewA & NewB;

function useNewInter(C: NewAB): void {
  const a: { a: string } = new C("hi");
  const b: { b: number } = new C(42);
  // @ts-expect-error No overload matches this call
  const bad = new C(true);
}

type ObjCallA = { (x: string): number; tag: "a" };
type ObjCallB = { (x: number): string; extra: boolean };
type ObjCallAB = ObjCallA & ObjCallB;

function useObjCallInter(o: ObjCallAB): void {
  const n: number = o("hi");
  const s: string = o(42);
  const t: "a" = o.tag;
  const e: boolean = o.extra;
}

// ---------------------------------------------------------------------------
// 2. Contextual typing of closure arguments per candidate overload
// ---------------------------------------------------------------------------

declare function onEvent(ev: "num", cb: (n: number) => number): number;
declare function onEvent(ev: "str", cb: (s: string) => number): number;

function testOnEventNum(): void {
  const r: number = onEvent("num", (x) => x + 1);
}

function testOnEventStr(): void {
  const r: number = onEvent("str", (x) => x.length);
  // @ts-expect-error No overload matches this call
  const bad: number = onEvent("str", (x) => x.nonexistent);
}

declare function withOptionalCb(x: string): number;
declare function withOptionalCb(x: string, cb: (s: string) => number): number;

function testOptionalCb(): void {
  const n: number = withOptionalCb("hi", (s) => s.length);
  // @ts-expect-error No overload matches this call
  const bad: number = withOptionalCb("hi", (s) => s + 1);
}
