// Relative directory side-effect imports in bundler mode (pinned to pre-change TS2307).
// @skjs-expect-error Cannot find module '.' or its corresponding type declarations
import ".";
// @skjs-expect-error Cannot find module '..' or its corresponding type declarations
import "..";
// @skjs-expect-error Cannot find module './' or its corresponding type declarations
import "./";
