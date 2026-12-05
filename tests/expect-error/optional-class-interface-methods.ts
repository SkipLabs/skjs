// Pinning tests for optional method syntax (`m?(): T`) on interfaces, classes,
// and ambient classes. Pre-change: `TEnv::addFields` hardcodes
// `isOptional => false` for `ClassFieldMethod`, so optional methods are treated
// as required (unsoundly allowing unguarded calls, rejecting `{}` / omitting
// `implements`, missing TS2687 on mixed overloads, and blaming object spread
// for already-optional interface methods).

declare const SYM: unique symbol;

interface OptGreeter {
  greet?(): string;
}

interface SymOpt {
  [SYM]?(): string;
}

interface OptNew {
  new?(): object;
}

interface OverloadedOpt {
  m?(x: number): number;
  m?(x: string): string;
}

interface MixedOpt {
  m?(): void;
  m(x: number): void;
}

class ClassOptMethod {
  m?(): number {
    return 1;
  }
  callOwn(): number {
    // Pre-change: unsoundly accepted even though `m?` is optional.
    return this.m();
  }
}

declare class AmbientOpt {
  m?(): number;
  static sm?(): number;
}

interface BaseReq {
  m(): number;
}

// Pre-change: unsoundly accepted even though `SubOpt.m?` weakens required `m`.
interface SubOpt extends BaseReq {
  m?(): number;
}

interface ReqGreeter {
  greet(): string;
}

// 1. Calling an optional interface method without narrowing.
export function callOptInterfaceMethod(g: OptGreeter): string {
  // Pre-change: unsoundly accepted.
  return g.greet();
}

// 2. Omitting an optional interface method in an object literal.
export function omitOptInterfaceMethod(): OptGreeter {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

// 3. Spreading an already-optional interface method must not blame the spread.
export function spreadOptInterfaceMethod(g: OptGreeter): string {
  const copy = { ...g };
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: OptGreeter) => string | undefined' is not a function
  // @skjs-expect-error-line3 Object spread copies only own enumerable properties, so 'greet' may be undefined (prototype and non-enumerable properties are not copied)
  return copy.greet();
}

// 4. Optional symbol-keyed interface method: unguarded call & omission.
export function callSymOptMethod(s: SymOpt): string {
  // Pre-change: unsoundly accepted.
  return s[SYM]();
}

export function omitSymOptMethod(): SymOpt {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return {};
}

// 5. Optional `new?()` method on an interface is optional, not required.
export function callOptNewMethod(n: OptNew): object {
  // Pre-change: unsoundly accepted.
  return n.new();
}

// 6. Overloaded optional interface method: unguarded call.
export function callOverloadedOptMethod(o: OverloadedOpt): number {
  // Pre-change: unsoundly accepted.
  return o.m(1);
}

// 7. Mixed optional and required overloads on an interface (should be TS2687).
export function useMixedOpt(x: MixedOpt): void {
  x.m();
}

// 8. Implementing an interface by omitting its optional method.
// @skjs-expect-error This class incorrectly implements 'OptGreeter'
class ImplOmitsOpt implements OptGreeter {}

// 9. Calling an optional class method externally.
export function callClassOptMethod(c: ClassOptMethod): number {
  // Pre-change: unsoundly accepted.
  return c.m();
}

// 10. Calling optional instance and static methods on an ambient class.
export function callAmbientOptMethod(a: AmbientOpt): number {
  // Pre-change: unsoundly accepted.
  return a.m();
}

export function callAmbientStaticOptMethod(): number {
  // Pre-change: unsoundly accepted.
  return AmbientOpt.sm();
}

// 11. Weakening a required method to optional in a sub-interface.
export function useSubOpt(s: SubOpt): number {
  return s.m();
}

// Control: a required interface method stays directly callable.
export function callRequiredInterfaceMethod(g: ReqGreeter): string {
  return g.greet();
}
