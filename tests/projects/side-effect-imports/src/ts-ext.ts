// Explicit .ts extension in a side-effect import requires allowImportingTsExtensions.
// @ts-expect-error An import path can only end with a '.ts' extension when 'allowImportingTsExtensions' is enabled.
import "./side-effect.ts";
