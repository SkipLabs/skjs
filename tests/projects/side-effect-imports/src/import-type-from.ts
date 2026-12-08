// Type-only default import named `from` must stay recognized as `import type`.
import type from from "./default-dep.js";

function useTypeOnly(x: from): number {
  return x;
}

function useAsValue(): number {
  // @ts-expect-error 'from' cannot be used as a value because it was imported using 'import type'.
  return from;
}
