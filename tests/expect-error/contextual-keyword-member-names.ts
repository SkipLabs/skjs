// Contextual modifier keywords used as member, property, and parameter names
// across classes, interfaces, object types, object literals, and parameters.

class ModifierNamedFields {
  abstract: number = 1;
  async: number = 2;
  private: number = 3;
  protected: number = 4;
  public: number = 5;
  readonly: number = 6;
  static: number = 7;
  get: number = 8;
  set: number = 9;
  override: number = 10;
  declare: number = 11;
}

class ModifierNamedMethods {
  abstract(): number {
    return 1;
  }
  async(): number {
    return 2;
  }
  private(): number {
    return 3;
  }
  protected(): number {
    return 4;
  }
  public(): number {
    return 5;
  }
  readonly(): number {
    return 6;
  }
  static(): number {
    return 7;
  }
  get(): number {
    return 8;
  }
  set(): number {
    return 9;
  }
  override(): number {
    return 10;
  }
  declare(): number {
    return 11;
  }
}

class ModifierNamedGenericMethods {
  abstract<T>(x: T): T {
    return x;
  }
  async<T>(x: T): T {
    return x;
  }
  private<T>(x: T): T {
    return x;
  }
  protected<T>(x: T): T {
    return x;
  }
  public<T>(x: T): T {
    return x;
  }
  readonly<T>(x: T): T {
    return x;
  }
  static<T>(x: T): T {
    return x;
  }
}

class ModifierNamedOptionalFields {
  abstract?: number;
  async?: number;
  private?: number;
  protected?: number;
  public?: number;
  readonly?: number;
  static?: number;
}

class ModifiersBeforeModifierNames {
  public public: number = 1;
  private private: number = 2;
  protected protected: number = 3;
  readonly readonly: number = 4;
  static readonly static: number = 5;
  public readonly abstract: number = 6;
  private static readonly async: number = 7;

  public publicMethod(): number {
    return this.public + this.private;
  }
  static staticMethod(): number {
    return (
      ModifiersBeforeModifierNames.static + ModifiersBeforeModifierNames.async
    );
  }
  async asyncMethod(): Promise<number> {
    return this.public;
  }
}

class StaticNamedStaticMethod {
  static static(): number {
    return 1;
  }
}

class PublicNamedPublicMethod {
  public public(): number {
    return 1;
  }
}

class AsyncNamedAsyncMethod {
  async async(): Promise<number> {
    return 1;
  }
}

// `static` allows a line terminator before the member it modifies, matching tsc.
// prettier-ignore
class StaticAcrossNewline {
  static
  readonly value: number = 42;
  static
  make(): number {
    return StaticAcrossNewline.value;
  }
}

// Non-static modifiers terminate via ASI at a newline, becoming unannotated fields.
// prettier-ignore
class AsiPublic {
  // @skjs-expect-error Field 'public' has no initializer and is not assigned in the constructor
  // @skjs-expect-error Member 'public' must have an explicit type annotation
  public
  x: number = 1;
}

class BareModifierFields {
  // @skjs-expect-error Field 'static' has no initializer and is not assigned in the constructor
  // @skjs-expect-error Member 'static' must have an explicit type annotation
  static;
}

interface InterfaceModifierNames {
  abstract: number;
  async: number;
  private: number;
  protected: number;
  public: number;
  readonly: number;
  static: number;
}

interface InterfaceReadonlyMethod {
  readonly(): string;
}

interface InterfaceReadonlyGenericMethod {
  readonly<T>(x: T): T;
}

interface InterfaceReadonlyOptionalProp {
  readonly?: number;
}

interface InterfaceReadonlyReadonlyProp {
  readonly readonly: number;
}

type ObjReadonlyMethod = { readonly(): string };
type ObjReadonlyGenericMethod = { readonly<T>(x: T): T };
type ObjReadonlyProp = { readonly: number };
type ObjReadonlyOptionalProp = { readonly?: number };
type ObjReadonlyReadonlyProp = { readonly readonly: number };

// prettier-ignore
type AsiObjReadonly = {
  // @skjs-expect-error Member 'readonly' must have an explicit type annotation
  readonly
  x: number;
};

function testContextualKeywordMembers(
  o1: ObjReadonlyMethod,
  o2: ObjReadonlyGenericMethod,
  o3: ObjReadonlyProp,
  o4: ObjReadonlyOptionalProp,
  o5: ObjReadonlyReadonlyProp,
  i1: InterfaceReadonlyMethod,
  i2: InterfaceReadonlyGenericMethod,
  i3: InterfaceReadonlyOptionalProp,
  i4: InterfaceReadonlyReadonlyProp,
  i5: InterfaceModifierNames,
): void {
  const s1: string = o1.readonly();
  const n2: number = o2.readonly<number>(1);
  const n3: number = o3.readonly;
  o3.readonly = 2;
  const n4: number | undefined = o4.readonly;
  const n5: number = o5.readonly;

  const s6: string = i1.readonly();
  const n7: number = i2.readonly<number>(1);
  const n8: number | undefined = i3.readonly;
  const n9: number = i4.readonly;
  i5.readonly = 2;

  const c1 = new ModifierNamedFields();
  const fSum: number =
    c1.abstract +
    c1.async +
    c1.private +
    c1.protected +
    c1.public +
    c1.readonly +
    c1.static +
    c1.get +
    c1.set +
    c1.override +
    c1.declare;

  const c2 = new ModifierNamedMethods();
  const mSum: number =
    c2.abstract() +
    c2.async() +
    c2.private() +
    c2.protected() +
    c2.public() +
    c2.readonly() +
    c2.static() +
    c2.get() +
    c2.set() +
    c2.override() +
    c2.declare();

  const c3 = new ModifierNamedGenericMethods();
  const gSum: number =
    c3.abstract<number>(1) +
    c3.async<number>(1) +
    c3.private<number>(1) +
    c3.protected<number>(1) +
    c3.public<number>(1) +
    c3.readonly<number>(1) +
    c3.static<number>(1);

  const c4 = new ModifiersBeforeModifierNames();
  const mpSum: number =
    c4.public +
    c4.readonly +
    c4.abstract +
    c4.publicMethod() +
    ModifiersBeforeModifierNames.static +
    ModifiersBeforeModifierNames.staticMethod();

  const ss: number = StaticNamedStaticMethod.static();
  const pp: number = new PublicNamedPublicMethod().public();
  const aa: Promise<number> = new AsyncNamedAsyncMethod().async();
  const snl: number = StaticAcrossNewline.make();

  const lit = {
    abstract: 1,
    async: 2,
    private: 3,
    protected: 4,
    public: 5,
    readonly: 6,
    static: 7,
  };
  const litM = {
    abstract(): number {
      return 1;
    },
    async(): number {
      return 2;
    },
    private(): number {
      return 3;
    },
    protected(): number {
      return 4;
    },
    public(): number {
      return 5;
    },
    readonly(): number {
      return 6;
    },
    static(): number {
      return 7;
    },
  };
  const litSum: number =
    lit.abstract +
    lit.async +
    lit.private +
    lit.protected +
    lit.public +
    lit.readonly +
    lit.static +
    litM.abstract() +
    litM.async() +
    litM.private() +
    litM.protected() +
    litM.public() +
    litM.readonly() +
    litM.static();

  void s1;
  void n2;
  void n3;
  void n4;
  void n5;
  void s6;
  void n7;
  void n8;
  void n9;
  void fSum;
  void mSum;
  void gSum;
  void mpSum;
  void ss;
  void pp;
  void aa;
  void snl;
  void litSum;
}

function testReadonlyObjWriteRejected(o: ObjReadonlyReadonlyProp): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  o.readonly = 2;
}

function testReadonlyIfaceWriteRejected(
  i: InterfaceReadonlyReadonlyProp,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  i.readonly = 2;
}

function testPrivateFieldNamedPrivateRejected(
  c: ModifiersBeforeModifierNames,
): number {
  // @skjs-expect-error Property 'private' is private and only accessible within class 'ModifiersBeforeModifierNames'
  return c.private;
}

function testReadonlyFieldNamedReadonlyRejected(
  c: ModifiersBeforeModifierNames,
): void {
  // @skjs-expect-error Type is not assignable to the assignment target's type
  c.readonly = 9;
}

function testStaticFieldNamedStaticOnInstanceRejected(
  c: ModifiersBeforeModifierNames,
): number {
  // @skjs-expect-error Property 'static' does not exist on this type
  return c.static;
}

function testModifierNamedParams(readonly: number, abstract: number): number {
  return readonly + abstract;
}

class CtorModifierParamProps {
  constructor(
    public readonly: number,
    readonly abstract: number,
  ) {}
}
