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

// Pre-fix bug pinned below: `.d.mts` and `.d.cts` are not recognized as ambient
// declaration files (only `.d.ts` is checked), so `AmbientMts`, `AmbientCts`,
// and subclasses extending them are currently treated as fully-known classes
// whose fresh `new` instances are closed (and nominal).

function freshMtsToReadonlyOpt(): FooReadonly {
  return new AmbientMts();
}

function freshSubOfMtsToReadonlyOpt(): FooReadonly {
  return new SubOfMts();
}

function freshCtsToReadonlyOpt(): FooReadonly {
  return new AmbientCts();
}

function freshSubOfCtsToReadonlyOpt(): FooReadonly {
  return new SubOfCts();
}

function structuralMtsFromArray(xs: number[] & { readonly a: number }): string {
  // @skjs-expect-error Type of value is not assignable to the variable's type annotation
  const c: AmbientMts = xs;
  if (Array.isArray(c)) {
    const n: never = c;
    return n;
  }
  return "";
}
