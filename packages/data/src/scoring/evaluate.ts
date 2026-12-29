import { strongestGroup, type GroupId, type Scorer } from "@namegen/core";

export type Evaluation = {
  /** Share of names whose own group scores highest. */
  correct: number;
  /** Average share of the names' own group. */
  ownShare: number;
  /** Lowest own-group share first. */
  misses: { name: string; share: number }[];
};

export function evaluate(scorer: Scorer, id: GroupId, names: readonly string[]): Evaluation {
  const scored = names.map((name) => ({ name, mix: scorer.measure(name) }));
  const average = (values: number[]) => values.reduce((a, b) => a + b, 0) / values.length;

  return {
    correct: average(scored.map(({ mix }) => (strongestGroup(mix) === id ? 1 : 0))),
    ownShare: average(scored.map(({ mix }) => mix[id])),
    misses: scored
      .map(({ name, mix }) => ({ name, share: mix[id] }))
      .sort((a, b) => a.share - b.share || (a.name < b.name ? -1 : 1)),
  };
}

export const percent = (value: number) => `${(value * 100).toFixed(1)}%`;
