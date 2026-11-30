// Pinning tests for base-constructor virtual dispatch and construction-time
// `this` escape (docs/typescript-soundness-holes.md).
// Note: tsc --strict --noEmit accepts the unsafe virtual-dispatch patterns
// below even though they throw at runtime on `new Derived()`.

// 1. Canonical base-constructor virtual dispatch (soundness-holes repro).
class BaseDirect {
  constructor() {
    this.init();
  }
  init(): void {}
}

export class DerivedDirect extends BaseDirect {
  x: number = 1;
  init(): void {
    const s: string = this.x.toFixed(2);
    void s;
  }
}

// 2. Bracket access to an overridable method in a constructor.
class BaseBracket {
  constructor() {
    this["init"]();
  }
  init(): void {}
}

// 3. Optional chaining on an overridable method in a constructor.
class BaseOptional {
  constructor() {
    // @skjs-expect-warning This '?.' is unnecessary; the value is never nullish, so use '.' instead
    this?.init();
  }
  init(): void {}
}

// 4. Extracting an overridable method reference in a constructor.
class BaseExtract {
  constructor() {
    const f = this.init;
    void f;
  }
  init(): void {}
}

// 5. Closure capturing `this` and calling an overridable method in a constructor.
class BaseClosure {
  constructor() {
    const cb = (): void => {
      this.init();
    };
    cb();
  }
  init(): void {}
}

// 6. Constructor parameter default calling an overridable method.
class BaseDefaultParam {
  a: number;
  constructor(x: number = this.compute()) {
    this.a = x;
  }
  compute(): number {
    return 1;
  }
}

// 7. Derived constructor calling an inherited/overridden method after super().
class MidBase {
  baseVal: number = 1;
  init(): void {}
}

class MidDerived extends MidBase {
  x: number;
  constructor() {
    super();
    this.x = 2;
    this.init();
  }
}

// 8. Field initializer calling an overridable method.
class FieldInitVirtual {
  a: number = this.compute();
  compute(): number {
    return 1;
  }
}

// 9. Field initializer calling a private method before later fields initialize.
class FieldInitPrivate {
  a: number = this.setup();
  b: number = 1;
  private setup(): number {
    return this.b + 1;
  }
}

// 10. Arrow field initializer calling an overridable method.
class FieldInitArrowVirtual {
  a: number = 1;
  fn: () => void = (): void => {
    this.init();
  };
  init(): void {}
}

// 11. Transitive private helper (1-hop) calling an overridable method.
class TransitivePrivate1 {
  a: number;
  constructor() {
    this.a = 1;
    this.setup();
  }
  private setup(): void {
    this.init();
  }
  init(): void {}
}

// 12. Transitive private helper (2-hop) calling an overridable method.
class TransitivePrivate2 {
  a: number;
  constructor() {
    this.a = 1;
    this.h1();
  }
  private h1(): void {
    this.h2();
  }
  private h2(): void {
    this.init();
  }
  init(): void {}
}

// 13. Transitive private helper escaping `this`.
function takeUnknown(x: unknown): number {
  void x;
  return 1;
}

class TransitivePrivateEscape {
  a: number;
  constructor() {
    this.a = 1;
    this.leak();
  }
  private leak(): void {
    void takeUnknown(this);
  }
}

// 14. Standalone `this` escape channels in constructors and field initializers.
function takeShape(o: { init(): void }): void {
  o.init();
}

class EscapeAlias {
  constructor() {
    const self = this;
    self.init();
  }
  init(): void {}
}

class EscapeParam {
  constructor() {
    takeShape(this);
  }
  init(): void {}
}

class EscapeUnknown {
  a: number = 1;
  constructor() {
    void takeUnknown(this);
  }
}

class EscapeInstanceofBase {
  a: number = 1;
  constructor() {
    if (this instanceof EscapeInstanceofDerived) {
      const s: string = this.x.toFixed(2);
      void s;
    }
  }
}

class EscapeInstanceofDerived extends EscapeInstanceofBase {
  x: number = 1;
}

class EscapeDestructure {
  constructor() {
    const { init } = this;
    void init;
  }
  init(): void {}
}

class EscapeFieldInit {
  a: number = takeUnknown(this);
}

// 15. Private helper called BEFORE own field is assigned (already rejected).
class PrivateBeforeInit {
  a: number;
  constructor() {
    void this.helper();
    // @skjs-expect-error Cannot add a field to this object after it has been used
    this.a = 1;
  }
  private helper(): number {
    return this.a + 1;
  }
}

// --- Positive cases (must remain accepted) ---

// P1. Private helper called after own fields are initialized (only accesses fields).
export class SafePrivateDirect {
  a: number;
  private secret: number;
  constructor(n: number) {
    this.a = n;
    this.secret = n * 2;
    this.normalize();
  }
  private normalize(): void {
    if (this.a < 0) {
      this.a = 0;
    }
    this.secret = this.a + 1;
  }
  getSecret(): number {
    return this.secret;
  }
}

// P2. Safe 2-hop / mutually recursive private helpers called from constructor.
export class SafePrivateChain {
  a: number;
  constructor(n: number) {
    this.a = n;
    this.step1(2);
  }
  private step1(k: number): void {
    if (k > 0) {
      this.a = this.a + 1;
      this.step2(k - 1);
    }
  }
  private step2(k: number): void {
    if (k > 0) {
      this.step1(k - 1);
    }
  }
}

// P3. Private method calling an overridable method is fine when NOT called from constructor.
export class PrivateOnlyFromMethod {
  a: number;
  constructor() {
    this.a = 1;
  }
  private helper(): void {
    this.init();
  }
  init(): void {}
  run(): void {
    this.helper();
  }
}

// P4. Normal derived constructor calling super(), assigning own fields, reading inherited fields.
export class SafeDerivedBase {
  baseVal: number;
  constructor(v: number) {
    this.baseVal = v;
  }
  init(): void {}
}

export class SafeDerived extends SafeDerivedBase {
  ownVal: number;
  constructor(v: number) {
    super(v);
    this.ownVal = v + 1;
    const sum: number = this.baseVal + this.ownVal;
    void sum;
  }
}

// P5. Calling a public method on a DIFFERENT already-constructed instance is safe.
export class SafeOtherInstance {
  a: number;
  constructor(other: SafeOtherInstance | null) {
    this.a = other !== null ? other.compute() : 0;
  }
  compute(): number {
    return this.a + 1;
  }
}

// P6. Field initializers reading earlier data fields (including private data fields)
// and capturing them in arrow fields.
export class SafeFieldInit {
  private secret: number = 10;
  n: number = this.secret + 1;
  m: () => number = (): number => this.n + this.secret;
}

export function useClasses(
  a: BaseBracket,
  b: BaseOptional,
  c: BaseExtract,
  d: BaseClosure,
  e: BaseDefaultParam,
  f: MidDerived,
  g: FieldInitVirtual,
  h: FieldInitPrivate,
  i: FieldInitArrowVirtual,
  j: TransitivePrivate1,
  k: TransitivePrivate2,
  l: TransitivePrivateEscape,
  m: EscapeAlias,
  n: EscapeParam,
  o: EscapeUnknown,
  p: EscapeInstanceofDerived,
  q: EscapeDestructure,
  r: EscapeFieldInit,
  s: PrivateBeforeInit,
): void {
  void a;
  void b;
  void c;
  void d;
  void e;
  void f;
  void g;
  void h;
  void i;
  void j;
  void k;
  void l;
  void m;
  void n;
  void o;
  void p;
  void q;
  void r;
  void s;
}
