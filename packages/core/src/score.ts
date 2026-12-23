import { SCORE_CONFIG } from "./config";
import { GROUP_IDS, type Dataset, type GroupId, type Mix } from "./types";

export type ScoreSettings = { smoothing: number; neighbour: number; sharpness: number };

export type Scorer = {
  /** The mix a name actually has. Groups without data get 0. */
  measure: (name: string) => Mix;
};

const emptyMix = (): Mix => ({ slavic: 0, norse: 0, japanese: 0, arabic: 0 });

/** Overlapping letter triples, with "^" at the start and "$" at the end of each word. */
export function lettersInTriples(name: string): string[] {
  return (name.toLowerCase().match(/[a-z]+/g) ?? []).flatMap((word) => {
    const text = `^${word}$`;
    return Array.from({ length: text.length - 2 }, (_, i) => text.slice(i, i + 3));
  });
}

/** Lets every value count its neighbours too: `strength` for the next one, squared for the one after. */
function addNeighbours(values: number[], strength: number): number[] {
  return values.map((_, i) =>
    values.reduce((sum, value, j) => sum + value * strength ** Math.abs(i - j), 0),
  );
}

export function createScorer(
  groups: Dataset["groups"],
  settings: ScoreSettings = SCORE_CONFIG,
): Scorer {
  const { smoothing, neighbour, sharpness } = settings;
  const ids = GROUP_IDS.filter((id) => groups[id]);
  if (ids.length === 0) throw new Error("No groups to score against");
  const vocabulary = new Set(ids.flatMap((id) => Object.keys(groups[id]!.triples))).size;
  const models = ids.map((id) => {
    const counts = new Map(Object.entries(groups[id]!.triples));
    const total = [...counts.values()].reduce((sum, n) => sum + n, 0) + smoothing * vocabulary;
    return { id, logP: (t: string) => Math.log(((counts.get(t) ?? 0) + smoothing) / total) };
  });

  return {
    measure(name) {
      const mix = emptyMix();
      const triples = lettersInTriples(name);
      if (triples.length === 0) return mix;
      const evidence = models.map(({ logP }) => addNeighbours(triples.map(logP), neighbour));
      triples.forEach((_, i) => {
        const best = Math.max(...evidence.map((values) => values[i]!));
        // Relative to the best group, so the powers never underflow.
        const powers = evidence.map((values) => Math.exp(sharpness * (values[i]! - best)));
        const sum = powers.reduce((a, b) => a + b, 0);
        models.forEach(({ id }, g) => {
          mix[id] += powers[g]! / sum / triples.length;
        });
      });
      return mix;
    },
  };
}

/** The group with the largest share. */
export function strongestGroup(mix: Mix): GroupId {
  return GROUP_IDS.reduce((best, id) => (mix[id] > mix[best] ? id : best));
}

/** Largest gap between a measured and a chosen share, in points (0..100). */
export function driftBetween(measured: Mix, chosen: Mix): number {
  return Math.max(...GROUP_IDS.map((id) => Math.abs(measured[id] - chosen[id]))) * 100;
}
