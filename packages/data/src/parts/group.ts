import { createRng, DATA_CONFIG, lettersInTriples, type GroupId, type Position, type Rng } from "@namegen/core";
import type { Kind, NameList } from "../sources/nameList";
import { splitName } from "./split";

export type GroupPart = {
  text: string;
  /** Share of the position's total. Positions where the part is too rare are left out. */
  weights: Partial<Record<Position, number>>;
};

/** Contents of one file in ../../generated. */
export type GroupData = {
  id: GroupId;
  parts: GroupPart[];
  triples: Record<string, number>;
};

export type BuildOptions = {
  minCount: number;
  /** Gives given names, surnames and places the same total weight. */
  balanceKinds: boolean;
  /** For names that are nearly all of two syllables: each part may also be used in the middle. */
  twoSyllables?: boolean;
};

const POSITIONS: Position[] = ["start", "mid", "end"];

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

export function shuffle<T>(items: readonly T[], rng: Rng): T[] {
  const order = [...items];

  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));

    [order[i], order[j]] = [order[j]!, order[i]!];
  }

  return order;
}

/** Splits names into those used for the data and those kept for testing the scorer. */
export function holdBack(names: NameList): { used: NameList; heldBack: string[] } {
  const rng = createRng(DATA_CONFIG.holdoutSeed);
  // Sorted first, so the result doesn't depend on the order of the source files.
  const order = shuffle([...names.keys()].sort(byText), rng);
  const heldBack = order.slice(0, Math.round(order.length * DATA_CONFIG.holdoutShare)).sort(byText);
  const skip = new Set(heldBack);

  return { used: new Map([...names].filter(([name]) => !skip.has(name))), heldBack };
}

/** Weights average 1. With `balanceKinds`, each kind of name gets the same total. */
function nameWeights(names: NameList, balanceKinds: boolean): Map<string, number> {
  if (!balanceKinds) {
    return new Map([...names.keys()].map((name) => [name, 1]));
  }

  const sizes = new Map<Kind, number>();

  for (const kinds of names.values()) {
    for (const kind of kinds) {
      sizes.set(kind, (sizes.get(kind) ?? 0) + 1);
    }
  }

  return new Map(
    [...names].map(([name, kinds]) => {
      const share = [...kinds].reduce((sum, kind) => sum + 1 / sizes.get(kind)!, 0);

      return [name, (share * names.size) / sizes.size];
    }),
  );
}

function positionsOf(index: number, count: number, twoSyllables: boolean): Position[] {
  if (count === 1) {
    return twoSyllables ? POSITIONS : ["start", "end"];
  }

  if (twoSyllables && count === 2) {
    return [index === 0 ? "start" : "end", "mid"];
  }

  return [index === 0 ? "start" : index === count - 1 ? "end" : "mid"];
}

export function buildGroup(
  id: GroupId,
  names: NameList,
  options: BuildOptions,
): GroupData {
  const weights = nameWeights(names, options.balanceKinds);
  const seen = new Map<string, Record<Position, { count: number; weight: number }>>();
  const triples = new Map<string, number>();

  for (const name of [...names.keys()].sort(byText)) {
    const weight = weights.get(name)!;

    for (const triple of lettersInTriples(name)) {
      triples.set(triple, (triples.get(triple) ?? 0) + weight);
    }

    const parts = splitName(name, id);

    parts.forEach((text, i) => {
      const { minPartLength, maxPartLength } = DATA_CONFIG;

      if (text.length < minPartLength || text.length > maxPartLength) {
        return;
      }

      const entry = seen.get(text) ?? {
        start: { count: 0, weight: 0 },
        mid: { count: 0, weight: 0 },
        end: { count: 0, weight: 0 },
      };

      for (const position of positionsOf(i, parts.length, options.twoSyllables ?? false)) {
        entry[position].count++;
        entry[position].weight += weight;
      }

      seen.set(text, entry);
    });
  }

  const totals = { start: 0, mid: 0, end: 0 };
  const kept = [...seen]
    .map(([text, uses]) => ({
      text,
      uses: POSITIONS.filter((position) => uses[position].count >= options.minCount).map(
        (position) => ({ position, weight: uses[position].weight }),
      ),
    }))
    .filter((part) => part.uses.length > 0);

  for (const { uses } of kept) {
    for (const use of uses) {
      totals[use.position] += use.weight;
    }
  }

  const sum = (part: (typeof kept)[number]) => part.uses.reduce((n, use) => n + use.weight, 0);

  return {
    id,
    // Most common first.
    parts: kept
      .sort((a, b) => sum(b) - sum(a) || byText(a.text, b.text))
      .map(({ text, uses }) => ({
        text,
        weights: Object.fromEntries(
          uses.map(({ position, weight }) => [
            position,
            Number((weight / totals[position]).toPrecision(6)),
          ]),
        ),
      })),
    triples: Object.fromEntries(
      [...triples].sort(([a], [b]) => byText(a, b)).map(([t, n]) => [t, Number(n.toFixed(3))]),
    ),
  };
}
