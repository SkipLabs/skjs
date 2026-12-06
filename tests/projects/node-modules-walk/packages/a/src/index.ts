import { tag } from "foo";
import { sharedVal } from "shared";
import { onlyA } from "nested-only";
import { dtTag } from "dt-pkg";
// @skjs-expect-error Cannot find module 'dt-pkg/sub' or its corresponding type declarations
import { dtSub } from "dt-pkg/sub";

function useFooFromA(): "nested-a" {
  return tag();
}

function useSharedFromA(): number {
  return sharedVal();
}

function useNestedOnlyFromA(): boolean {
  return onlyA;
}

function useDtFromA(): "nested-dt" {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return dtTag();
}

function useDtSubFromA(): number {
  // @skjs-expect-error Cannot find name
  return dtSub;
}

function badFooFromA(): "root" {
  // @skjs-expect-error Type of returned value is not assignable to the function's return type
  return tag();
}
