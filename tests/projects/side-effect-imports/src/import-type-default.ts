// Default import named `type` parses as a default binding, not `import type`.
import type from "./default-dep.js";

function useDefault(): number {
  return type;
}
