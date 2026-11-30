interface Callable {
  (x: string): number;
  (x: string, y: number): string;
}
declare const c: Callable;
export function use(): void {
  const a: number = c("hi");
  const b: string = c("hi", 1);
}
export function useBad(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: string = c("hi");
}
export function useBad2(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: number = c("hi", 1);
}

// Generic call signature
interface G {
  <T>(x: T): T;
}
declare const g: G;
export function useG(): void {
  const s: string = g("hi");
}
export function useGBad(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: number = g("hi");
}

// Merged interface declarations accumulate call signatures
interface M {
  (x: string): number;
}
interface M {
  (x: number): string;
}
declare const m: M;
export function useM(): void {
  const a: number = m("hi");
  const b: string = m(42);
}

// extends: own signatures resolve before inherited ones (derived-first, like tsc)
interface Base {
  (x: string | number): number;
}
interface Derived extends Base {
  (x: string): string;
}
declare const d: Derived;
export function useD(): void {
  const s: string = d("hi");
  const n: number = d(42);
}

// A matching function inhabits a callable interface; a non-callable object does not
interface Single {
  (x: string): number;
}
export function useSingle(): void {
  const f: Single = (x: string): number => 1;
}
export function useSingleBad(): void {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const bad: Single = { m: 1 };
}

// extends A, B: bases appear left-to-right (A before B), matching tsc
interface BaseA {
  (x: "hi"): number;
}
interface BaseB {
  (x: string): string;
}
interface SubAB extends BaseA, BaseB {}
declare const subAB: SubAB;
export function testExtendsBaseOrder(): void {
  const a: number = subAB("hi");
  const s: string = subAB("other");
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const b: string = subAB("hi");
}

// Merged interface overload order: later declarations resolve first,
// preserving top-to-bottom order within each declaration (matching tsc)
interface MergeOrder {
  (x: string): number;
  (x: string | number): boolean;
  new (x: string): { from: "first" };
  m(x: string): number;
}
interface MergeOrder {
  (x: "a"): "second-1";
  (x: "a" | "b"): "second-2";
  new (x: string | number): { from: "second" };
  m(x: string | number): string;
}
export function testMergeOrder(x: MergeOrder): void {
  const r1: "second-1" = x("a");
  const r2: "second-2" = x("b");
  const r3: number = x("c");
  const r4: boolean = x(1);
  const c1: { from: "second" } = new x("hi");
  const m1: string = x.m("hi");
}
