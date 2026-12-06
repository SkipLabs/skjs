// Default import named `type` combined with named imports (pinned to pre-change parse error).
// @skjs-expect-error 'a variable name' expected
import type, { extra } from "./default-dep.js";
