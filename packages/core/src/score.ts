import { SCORE_CONFIG } from "./config";
import { GROUP_IDS, perGroup, type Dataset, type GroupId, type Mix } from "./types";

export type ScoreSettings = { smoothing: number; neighbour: number; sharpness: number };

export type Scorer = {
  /** The mix a name actually has. Groups without data get 0. */
  measure: (name: string) => Mix;
  /**
   * How common the name's triples are in the chosen mix: the average base-10 logarithm of
   * their frequency. Closer to 0 is more familiar.
   */
  familiarity: (name: string, chosen: Mix) => number;
};

/** Overlapping letter triples, with "^" at the start and "$" at the end of each word. */
export function lettersInTriples(name: string): string[] {
  return (name.toLowerCase().match(/[a-z]+/g) ?? []).flatMap((word) => {
    const text = `^${word}$`;

    return Array.from({ length: text.length - 2 }, (_, i) => text.slice(i, i + 3));
  });
}

/**
 * Lets every value count its neighbours too: `strength` for the next one, squared for the
 * one after.
 */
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

  if (ids.length === 0) {
    throw new Error("No groups to score against");
  }

  const vocabulary = new Set(ids.flatMap((id) => Object.keys(groups[id]!.triples))).size;
  const models = ids.map((id) => {
    const counts = new Map(Object.entries(groups[id]!.triples));
    const seen = [...counts.values()].reduce((sum, n) => sum + n, 0);
    const total = seen + smoothing * vocabulary;

    return {
      id,
      logP: (t: string) => Math.log(((counts.get(t) ?? 0) + smoothing) / total),
      frequency: (t: string) => (counts.get(t) ?? 0) / seen,
    };
  });

  return {
    measure(name) {
      const mix: Mix = perGroup();
      const triples = lettersInTriples(name);

      if (triples.length === 0) {
        return mix;
      }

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
    familiarity(name, chosen) {
      const triples = lettersInTriples(name);
      const logs = triples.map((t) =>
        Math.log10(
          models.reduce<number>(
            (sum, m) => sum + chosen[m.id] * m.frequency(t),
            SCORE_CONFIG.unseenFrequency,
          ),
        ),
      );

      return logs.reduce((sum, n) => sum + n, 0) / Math.max(1, logs.length);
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
