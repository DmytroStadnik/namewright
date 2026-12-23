import type { GroupId } from "@namegen/core";
import arabic from "../generated/holdout/arabic.json";
import japanese from "../generated/holdout/japanese.json";
import norse from "../generated/holdout/norse.json";
import slavic from "../generated/holdout/slavic.json";

/** Names kept out of the data to test the scorer. The site doesn't load them. */
export const heldBack: Record<GroupId, string[]> = { slavic, norse, japanese, arabic };
