import { AmbientMts } from "./esm.mjs";
import { AmbientCts } from "./cjs.cjs";

interface FooReadonly {
  readonly a: number;
  readonly b?: string;
}

class SubOfMts extends AmbientMts {
  readonly c: boolean = true;
}

class SubOfCts extends AmbientCts {
  readonly c: boolean = true;
}

// `.d.mts` and `.d.cts` files are ambient declaration files just like `.d.ts`:
// `AmbientMts`, `AmbientCts`, and subclasses extending them stay open (never
// closed by #741) and structural (no nominal `ClassIdentity`).

function freshMtsToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new AmbientMts();
}

function freshSubOfMtsToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new SubOfMts();
}

function freshCtsToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new AmbientCts();
}

function freshSubOfCtsToReadonlyOpt(): FooReadonly {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return new SubOfCts();
}

function structuralMtsFromArray(xs: number[] & { readonly a: number }): string {
  const c: AmbientMts = xs;
  if (Array.isArray(c)) {
    // @skjs-expect-error Type of value is not assignable to the variable's type annotation
    const n: never = c;
    return n;
  }
  return "";
}
