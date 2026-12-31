import { perGroup, type Dataset, type Group, type GroupId, type Part } from "@namegen/core";
import anglosaxon from "../generated/anglosaxon.json";
import arabic from "../generated/arabic.json";
import celtic from "../generated/celtic.json";
import finnish from "../generated/finnish.json";
import french from "../generated/french.json";
import spanish from "../generated/spanish.json";
import basque from "../generated/basque.json";
import turkish from "../generated/turkish.json";
import luganda from "../generated/luganda.json";
import yoruba from "../generated/yoruba.json";
import greek from "../generated/greek.json";
import japanese from "../generated/japanese.json";
import latin from "../generated/latin.json";
import norse from "../generated/norse.json";
import slavic from "../generated/slavic.json";
import hebrew from "../generated/hebrew.json";
import korean from "../generated/korean.json";
import { affixes } from "./language/affixes";
import type { GroupData } from "./parts/group";
import { groupRules } from "./language/rules";

/** Combines the group files: a part that several groups have becomes one part. */
export function mergeGroups(all: GroupData[]): Dataset {
  const parts = new Map<string, Part>();
  const groups: Partial<Record<GroupId, Group>> = {};

  for (const { id, parts: groupParts, triples } of all) {
    groups[id] = { id, triples, ...groupRules[id] };

    for (const { text, weights } of groupParts) {
      const part = parts.get(text) ?? {
        text,
        weights: { start: perGroup(), mid: perGroup(), end: perGroup() },
      };

      part.weights.start[id] = weights.start ?? 0;
      part.weights.mid[id] = weights.mid ?? 0;
      part.weights.end[id] = weights.end ?? 0;
      parts.set(text, part);
    }
  }

  return { parts: [...parts.values()], affixes, groups };
}

export const dataset: Dataset = mergeGroups([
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
] as GroupData[]);
