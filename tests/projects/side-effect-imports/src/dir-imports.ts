// Trailing-slash and dot relative side-effect imports under node16 report
// diagnostics cleanly instead of crashing with internal_error.
// @skjs-expect-error Relative imports require a '.js', '.mjs', or '.cjs' extension. Use 'moduleResolution: "bundler"' for extensionless imports.
// @ts-expect-error Cannot find module './' or its corresponding type declarations
import "./";
// @skjs-expect-error Relative imports require a '.js', '.mjs', or '.cjs' extension. Use 'moduleResolution: "bundler"' for extensionless imports.
// @ts-expect-error Cannot find module '../' or its corresponding type declarations
import "../";
// @skjs-expect-error Relative imports require a '.js', '.mjs', or '.cjs' extension. Use 'moduleResolution: "bundler"' for extensionless imports.
// @ts-expect-error Cannot find module '.' or its corresponding type declarations
import ".";
// @skjs-expect-error Relative imports require a '.js', '.mjs', or '.cjs' extension. Use 'moduleResolution: "bundler"' for extensionless imports.
// @ts-expect-error Cannot find module '..' or its corresponding type declarations
import "..";
