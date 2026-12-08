import { tag } from "foo";
import { sharedVal } from "shared";
import { depVer } from "dep-outer";
import { nestedDepVer } from "uses-nested";
import { dtTag } from "dt-pkg";

function useFromB(): ["root", number, "outer", "inner", "root-dt"] {
  return [tag(), sharedVal(), depVer, nestedDepVer, dtTag()];
}
