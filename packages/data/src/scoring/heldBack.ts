import type { GroupId } from "@namegen/core";
import anglosaxon from "../../generated/holdout/anglosaxon.json";
import arabic from "../../generated/holdout/arabic.json";
import celtic from "../../generated/holdout/celtic.json";
import finnish from "../../generated/holdout/finnish.json";
import french from "../../generated/holdout/french.json";
import spanish from "../../generated/holdout/spanish.json";
import basque from "../../generated/holdout/basque.json";
import turkish from "../../generated/holdout/turkish.json";
import luganda from "../../generated/holdout/luganda.json";
import yoruba from "../../generated/holdout/yoruba.json";
import greek from "../../generated/holdout/greek.json";
import hebrew from "../../generated/holdout/hebrew.json";
import japanese from "../../generated/holdout/japanese.json";
import korean from "../../generated/holdout/korean.json";
import latin from "../../generated/holdout/latin.json";
import norse from "../../generated/holdout/norse.json";
import slavic from "../../generated/holdout/slavic.json";

/** Names kept out of the data to test the scorer. The site doesn't load them. */
export const heldBack: Record<GroupId, string[]> = {
  slavic,
  norse,
  anglosaxon,
  latin,
  greek,
  arabic,
  japanese,
  celtic,
  finnish,
  spanish,
  french,
  basque,
  turkish,
  luganda,
  yoruba,
  hebrew,
  korean,
};
