// Construction-time virtual dispatch and standalone `this` escape
// (docs/typescript-soundness-holes.md, skjs-rules.md rule 41).
// Note: tsc --strict --noEmit (both TS 5.7.3 and TS 7) accepts cases 1-15
// even though they can observe uninitialized fields at runtime on
// `new Derived()`. Case 16 also triggers TS17009 in tsc.

// 1. Canonical base-constructor virtual dispatch (soundness-holes repro).
class BaseDirect {
  constructor() {
    // @skjs-expect-error Cannot access overridable method 'init' on 'this' during construction of class 'BaseDirect'; a subclass override may run before its fields are initialized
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
    // @skjs-expect-error Cannot access overridable method 'init' on 'this' during construction of class 'BaseBracket'; a subclass override may run before its fields are initialized
    this["init"]();
  }
  init(): void {}
}

// 3. Optional chaining on an overridable method in a constructor.
class BaseOptional {
  constructor() {
    // @skjs-expect-warning This '?.' is unnecessary; the value is never nullish, so use '.' instead
    // @skjs-expect-error Cannot access overridable method 'init' on 'this' during construction of class 'BaseOptional'; a subclass override may run before its fields are initialized
    this?.init();
  }
  init(): void {}
}

// 4. Extracting an overridable method reference in a constructor.
class BaseExtract {
  constructor() {
    // @skjs-expect-error Cannot access overridable method 'init' on 'this' during construction of class 'BaseExtract'; a subclass override may run before its fields are initialized
    const f = this.init;
    void f;
  }
  init(): void {}
}

// 5. Closure capturing `this` and calling an overridable method in a constructor.
class BaseClosure {
  constructor() {
    const cb = (): void => {
      // @skjs-expect-error Cannot access overridable method 'init' on 'this' during construction of class 'BaseClosure'; a subclass override may run before its fields are initialized
      this.init();
    };
    cb();
  }
  init(): void {}
}

// 6. Constructor parameter default calling an overridable method.
class BaseDefaultParam {
  a: number;
  // @skjs-expect-error Cannot access overridable method 'compute' on 'this' during construction of class 'BaseDefaultParam'; a subclass override may run before its fields are initialized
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
    // @skjs-expect-error Cannot access overridable method 'init' on 'this' during construction of class 'MidDerived'; a subclass override may run before its fields are initialized
    this.init();
  }
}

// 8. Field initializer calling an overridable method.
class FieldInitVirtual {
  // @skjs-expect-error Cannot access overridable method 'compute' on 'this' during construction of class 'FieldInitVirtual'; a subclass override may run before its fields are initialized
  a: number = this.compute();
  compute(): number {
    return 1;
  }
}

// 9. Field initializer calling a private method before later fields initialize.
class FieldInitPrivate {
  // @skjs-expect-error Cannot access method 'setup' on 'this' in a field initializer of class 'FieldInitPrivate'; not all fields are initialized yet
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
    // @skjs-expect-error Cannot access overridable method 'init' on 'this' during construction of class 'FieldInitArrowVirtual'; a subclass override may run before its fields are initialized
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
    // @skjs-expect-error Cannot access overridable method 'init' on 'this' during construction of class 'TransitivePrivate1'; a subclass override may run before its fields are initialized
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
    // @skjs-expect-error Cannot access overridable method 'init' on 'this' during construction of class 'TransitivePrivate2'; a subclass override may run before its fields are initialized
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
    // @skjs-expect-error Cannot use 'this' as a standalone value during construction of class 'TransitivePrivateEscape'; leaking 'this' before subclass initialization completes is unsound
    void takeUnknown(this);
  }
}

// 14. Standalone `this` escape channels in constructors and field initializers.
function takeShape(o: { init(): void }): void {
  o.init();
}

class EscapeAlias {
  constructor() {
    // @skjs-expect-error Cannot use 'this' as a standalone value during construction of class 'EscapeAlias'; leaking 'this' before subclass initialization completes is unsound
    const self = this;
    self.init();
  }
  init(): void {}
}

class EscapeParam {
  constructor() {
    // @skjs-expect-error Cannot use 'this' as a standalone value during construction of class 'EscapeParam'; leaking 'this' before subclass initialization completes is unsound
    takeShape(this);
  }
  init(): void {}
}

class EscapeUnknown {
  a: number = 1;
  constructor() {
    // @skjs-expect-error Cannot use 'this' as a standalone value during construction of class 'EscapeUnknown'; leaking 'this' before subclass initialization completes is unsound
    void takeUnknown(this);
  }
}

class EscapeInstanceofBase {
  a: number = 1;
  constructor() {
    // @skjs-expect-error Cannot use 'this' as a standalone value during construction of class 'EscapeInstanceofBase'; leaking 'this' before subclass initialization completes is unsound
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
    // @skjs-expect-error Cannot use 'this' as a standalone value during construction of class 'EscapeDestructure'; leaking 'this' before subclass initialization completes is unsound
    const { init } = this;
    void init;
  }
  init(): void {}
}

class EscapeFieldInit {
  // @skjs-expect-error Cannot use 'this' as a standalone value during construction of class 'EscapeFieldInit'; leaking 'this' before subclass initialization completes is unsound
  a: number = takeUnknown(this);
}

// 15. Private helper called BEFORE own field is assigned.
class PrivateBeforeInit {
  a: number;
  constructor() {
    // @skjs-expect-error Cannot access private method 'helper' on 'this' before all fields of class 'PrivateBeforeInit' are initialized
    void this.helper();
    // @skjs-expect-error Cannot add a field to this object after it has been used
    this.a = 1;
  }
  private helper(): number {
    return this.a + 1;
  }
}

// 16. Private helper called BEFORE super() initializes base fields.
class PrivateBeforeSuperBase {
  baseVal: number;
  constructor() {
    this.baseVal = 1;
  }
}

class PrivateBeforeSuperDerived extends PrivateBeforeSuperBase {
  constructor() {
    // @skjs-expect-error Cannot access private method 'peek' on 'this' before all fields of class 'PrivateBeforeSuperDerived' are initialized
    void this.peek();
    super();
  }
  private peek(): number {
    return this.baseVal + 1;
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
  t: PrivateBeforeSuperDerived,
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
  void t;
}
