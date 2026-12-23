import { createRng, DATA_CONFIG, type GroupId, type Position } from "@namegen/core";
import type { Kind, NameList } from "./sources";
import { splitName } from "./split";

export type GroupPart = { text: string; positions: Position[]; weight: number };

/** Contents of one file in ../generated. */
export type GroupData = {
  id: GroupId;
  parts: GroupPart[];
  triples: Record<string, number>;
};

const POSITIONS: Position[] = ["start", "mid", "end"];

const byText = (a: string, b: string) => (a < b ? -1 : a > b ? 1 : 0);

/** Splits names into those used for the data and those kept for testing the scorer. */
export function holdBack(names: NameList): { used: NameList; heldBack: string[] } {
  const rng = createRng(DATA_CONFIG.holdoutSeed);
  // Sorted first, so the result doesn't depend on the order of the source files.
  const order = [...names.keys()].sort(byText);
  for (let i = order.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [order[i], order[j]] = [order[j]!, order[i]!];
  }
  const heldBack = order.slice(0, Math.round(order.length * DATA_CONFIG.holdoutShare)).sort(byText);
  const skip = new Set(heldBack);
  return { used: new Map([...names].filter(([name]) => !skip.has(name))), heldBack };
}

/** Weights average 1. With `balanceKinds`, each kind of name gets the same total. */
function nameWeights(names: NameList, balanceKinds: boolean): Map<string, number> {
  if (!balanceKinds) return new Map([...names.keys()].map((name) => [name, 1]));
  const sizes = new Map<Kind, number>();
  for (const kinds of names.values()) {
    for (const kind of kinds) sizes.set(kind, (sizes.get(kind) ?? 0) + 1);
  }
  return new Map(
    [...names].map(([name, kinds]) => {
      const share = [...kinds].reduce((sum, kind) => sum + 1 / sizes.get(kind)!, 0);
      return [name, (share * names.size) / sizes.size];
    }),
  );
}

function positionsOf(index: number, count: number): Position[] {
  if (count === 1) return ["start", "end"];
  return [index === 0 ? "start" : index === count - 1 ? "end" : "mid"];
}

export function lettersInTriples(name: string): string[] {
  const text = `^${name}$`;
  return Array.from({ length: text.length - 2 }, (_, i) => text.slice(i, i + 3));
}

export function buildGroup(
  id: GroupId,
  names: NameList,
  options: { minCount: number; balanceKinds: boolean },
): GroupData {
  const weights = nameWeights(names, options.balanceKinds);
  const seen = new Map<string, { counts: Record<Position, number>; weight: number }>();
  const triples = new Map<string, number>();

  for (const name of [...names.keys()].sort(byText)) {
    const weight = weights.get(name)!;
    for (const triple of lettersInTriples(name)) {
      triples.set(triple, (triples.get(triple) ?? 0) + weight);
    }
    const parts = splitName(name, id);
    parts.forEach((text, i) => {
      if (text.length < DATA_CONFIG.minPartLength || text.length > DATA_CONFIG.maxPartLength) return;
      const entry = seen.get(text) ?? { counts: { start: 0, mid: 0, end: 0 }, weight: 0 };
      for (const position of positionsOf(i, parts.length)) entry.counts[position]++;
      entry.weight += weight;
      seen.set(text, entry);
    });
  }

  const kept = [...seen]
    .map(([text, { counts, weight }]) => ({
      text,
      positions: POSITIONS.filter((position) => counts[position] >= options.minCount),
      weight,
    }))
    .filter((part) => part.positions.length > 0);
  const total = kept.reduce((sum, part) => sum + part.weight, 0);

  return {
    id,
    parts: kept
      .map((part) => ({ ...part, weight: Number((part.weight / total).toPrecision(6)) }))
      .sort((a, b) => b.weight - a.weight || byText(a.text, b.text)),
    triples: Object.fromEntries(
      [...triples].sort(([a], [b]) => byText(a, b)).map(([t, n]) => [t, Number(n.toFixed(3))]),
    ),
  };
}
