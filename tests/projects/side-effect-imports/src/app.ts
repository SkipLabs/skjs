// Side-effect imports of relative and bare modules succeed and introduce no local bindings.
import "./side-effect.js";
// prettier-ignore
import './side-effect.js';
import "./side-effect.mjs";
import "./side-effect.cjs";
import "./app.js";
import "for-tests";
import "pkg-types";
import "pkg-exports";
import "pkg-exports/init";
import "dt-only";
// @skjs-expect-error Package subpath './private' is not defined by 'exports' in 'pkg-exports/package.json'
import "pkg-exports/private";
// @ts-expect-error Cannot find module '' or its corresponding type declarations
import "";

function noBindingLeaked(): boolean {
  // @ts-expect-error Cannot find name
  return sideEffectLoaded;
}
