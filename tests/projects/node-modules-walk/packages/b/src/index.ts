import { tag } from "foo";
import { sharedVal } from "shared";
import { depVer } from "dep-outer";
import { nestedDepVer } from "uses-nested";

function useFromB(): ["root", number, "outer", "inner"] {
  return [tag(), sharedVal(), depVer, nestedDepVer];
}
