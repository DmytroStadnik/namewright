import type { Dataset, GroupId } from "@namegen/core";

/** What the scorer has to reach, for each pair of groups and for all of them at once. */
export const TARGETS = {
  pair: { correct: 0.82, ownShare: 0.72 },
  all: { correct: 0.48 },
} as const;

export function pairsOf(ids: readonly GroupId[]): [GroupId, GroupId][] {
  return ids.flatMap((a, i) => ids.slice(i + 1).map((b): [GroupId, GroupId] => [a, b]));
}

export function pickGroups(groups: Dataset["groups"], ids: readonly GroupId[]): Dataset["groups"] {
  return Object.fromEntries(ids.map((id) => [id, groups[id]]));
}
