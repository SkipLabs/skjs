// Tests that optional method syntax (`m?(): T`) on interfaces, classes, and
// ambient classes preserves `isOptional` on `ClassFieldMethod`.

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
  // @skjs-expect-error All declarations of 'm' must have identical modifiers.
  m(x: number): void;
}

class ClassOptMethod {
  m?(): number {
    return 1;
  }
  callOwn(): number {
    // @skjs-expect-error This expression is not callable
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

// @skjs-expect-error This class incorrectly extends its base class
interface SubOpt extends BaseReq {
  m?(): number;
}

interface ReqGreeter {
  greet(): string;
}

// 1. Calling an optional interface method without narrowing.
export function callOptInterfaceMethod(g: OptGreeter): string {
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: OptGreeter) => string | undefined' is not a function
  // @skjs-expect-error-line3
  return g.greet();
}

export function callOptInterfaceMethodGuarded(
  g: OptGreeter,
): string | undefined {
  if (g.greet !== undefined) {
    return g.greet();
  }
  return undefined;
}

// 2. Omitting an optional interface method in an object literal.
export function omitOptInterfaceMethod(): OptGreeter {
  return {};
}

// 3. Spreading an already-optional interface method must not blame the spread.
export function spreadOptInterfaceMethod(g: OptGreeter): string {
  const copy = { ...g };
  // @skjs-expect-error This expression is not callable
  // @skjs-expect-error-line2 Type '(this: OptGreeter) => string | undefined' is not a function
  // @skjs-expect-error-line3
  return copy.greet();
}

// 4. Optional symbol-keyed interface method: unguarded call & omission.
export function callSymOptMethod(s: SymOpt): string {
  // @skjs-expect-error This expression is not callable
  return s[SYM]();
}

export function omitSymOptMethod(): SymOpt {
  return {};
}

// 5. Optional `new?()` method on an interface is optional, not required.
export function callOptNewMethod(n: OptNew): object {
  // @skjs-expect-error This expression is not callable
  return n.new();
}

// 6. Overloaded optional interface method: unguarded call vs optional chain.
export function callOverloadedOptMethod(o: OverloadedOpt): number {
  // @skjs-expect-error This expression is not callable
  return o.m(1);
}

export function callOverloadedOptMethodGuarded(
  o: OverloadedOpt,
): number | undefined {
  if (o.m !== undefined) {
    return o.m(1);
  }
  return undefined;
}

// 7. Mixed optional and required overloads on an interface report TS2687.
export function useMixedOpt(x: MixedOpt): void {
  // @skjs-expect-error This expression is not callable
  x.m();
}

// 8. Implementing an interface with an optional method: an open class omitting
// it is still rejected (width subtyping could add an incompatible `greet`),
// matching optional property fields; providing a required method succeeds.
// @skjs-expect-error This class incorrectly implements 'OptGreeter'
class ImplOmitsOpt implements OptGreeter {}

class ImplProvidesOpt implements OptGreeter {
  greet(): string {
    return "ok";
  }
}

// 9. Calling an optional class method externally.
export function callClassOptMethod(c: ClassOptMethod): number {
  // @skjs-expect-error This expression is not callable
  return c.m();
}

// 10. Calling optional instance and static methods on an ambient class.
export function callAmbientOptMethod(a: AmbientOpt): number {
  // @skjs-expect-error This expression is not callable
  return a.m();
}

export function callAmbientStaticOptMethod(): number {
  // @skjs-expect-error This expression is not callable
  return AmbientOpt.sm();
}

// 11. Weakening a required method to optional in a sub-interface.
export function useSubOpt(s: SubOpt): number {
  // @skjs-expect-error This expression is not callable
  return s.m();
}

// Control: a required interface method stays directly callable.
export function callRequiredInterfaceMethod(g: ReqGreeter): string {
  return g.greet();
}
