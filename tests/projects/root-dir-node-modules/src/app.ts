import { greet } from "foo";

function useRootAmbient(): string {
  // @skjs-expect-error Cannot find name
  return AUTO_FROM_ROOT;
}

function useRootPkg(): string {
  return greet();
}
