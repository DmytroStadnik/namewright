import type { GroupId } from "@namegen/core";
import anglosaxon from "../generated/holdout/anglosaxon.json";
import arabic from "../generated/holdout/arabic.json";
import greek from "../generated/holdout/greek.json";
import japanese from "../generated/holdout/japanese.json";
import latin from "../generated/holdout/latin.json";
import norse from "../generated/holdout/norse.json";
import slavic from "../generated/holdout/slavic.json";

/** Names kept out of the data to test the scorer. The site doesn't load them. */
export const heldBack: Record<GroupId, string[]> = {
  slavic,
  norse,
  anglosaxon,
  latin,
  greek,
  arabic,
  japanese,
};
