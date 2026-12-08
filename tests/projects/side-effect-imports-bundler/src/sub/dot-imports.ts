// Relative directory, trailing-slash, and directory path-alias side-effect imports in bundler mode.
import ".";
import "..";
import "./";
import "../";
import "../sub/";
import "@/sub";
import "@/sub/";
// @ts-expect-error Cannot find module './missing/' or its corresponding type declarations
import "./missing/";
// @ts-expect-error Cannot find module '../../../../../../../../../../missing.js' or its corresponding type declarations
import "../../../../../../../../../../missing.js";
