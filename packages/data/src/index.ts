import type { Dataset, Group, GroupId, Part } from "@namegen/core";
import japanese from "../generated/japanese.json";
import slavic from "../generated/slavic.json";
import { affixes } from "./affixes";
import type { GroupData } from "./group";
import { groupRules } from "./rules";

const noWeights = () => ({ slavic: 0, norse: 0, japanese: 0, arabic: 0 });

/** Combines the group files: a part that several groups have becomes one part. */
export function mergeGroups(all: GroupData[]): Dataset {
  const parts = new Map<string, Part>();
  const groups: Partial<Record<GroupId, Group>> = {};
  for (const { id, parts: groupParts, triples } of all) {
    const rules = groupRules[id];
    if (!rules) throw new Error(`No repair rules for ${id}`);
    groups[id] = { id, triples, ...rules };
    for (const { text, weights } of groupParts) {
      const part = parts.get(text) ?? {
        text,
        weights: { start: noWeights(), mid: noWeights(), end: noWeights() },
      };
      part.weights.start[id] = weights.start ?? 0;
      part.weights.mid[id] = weights.mid ?? 0;
      part.weights.end[id] = weights.end ?? 0;
      parts.set(text, part);
    }
  }
  return { parts: [...parts.values()], affixes, groups };
}

export const dataset: Dataset = mergeGroups([slavic, japanese] as GroupData[]);
