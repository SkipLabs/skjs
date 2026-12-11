import { greet } from "foo";

function useRootAmbient(): string {
  return AUTO_FROM_ROOT;
}

function useRootPkg(): string {
  return greet();
}
