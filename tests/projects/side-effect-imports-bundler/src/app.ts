// Side-effect imports in bundler mode: extensionless relative, explicit .ts,
// directory index, and tsconfig paths alias.
import "./side-effect";
import "./side-effect.ts";
import "./sub";
import "@/side-effect";
// @ts-expect-error Cannot find module './nonexistent' or its corresponding type declarations
import "./nonexistent";

function ok(): number {
  return 1;
}
