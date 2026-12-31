import { GROUP_IDS, type GroupId } from "@namegen/core";
import { dataset } from "@namegen/data";

/** The groups that have data. */
export const AVAILABLE = GROUP_IDS.filter((id) => dataset.groups[id]);

export const LABELS: Record<GroupId, string> = {
  slavic: "Slavic",
  norse: "Norse",
  anglosaxon: "Anglo-Saxon",
  celtic: "Celtic",
  finnish: "Finnish",
  latin: "Latin",
  greek: "Greek",
  spanish: "Spanish",
  french: "French",
  basque: "Basque",
  turkish: "Turkish",
  arabic: "Arabic",
  hebrew: "Hebrew",
  luganda: "Luganda",
  yoruba: "Yoruba",
  japanese: "Japanese",
  korean: "Korean",
};
