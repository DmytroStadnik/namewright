import { TRANSFORM_WEIGHTS } from "./config";
import { pickWeighted, type Rng } from "./rng";

export type Transformation = keyof typeof TRANSFORM_WEIGHTS;

const VOWELS = ["a", "e", "i", "o", "u"];

/** Consonants that sound close enough to stand in for each other. */
const PAIRS = ["k g", "t d", "p b", "s z", "v f", "r l", "m n", "sh zh"].map((p) => p.split(" "));
const RELATED = new Map(PAIRS.flatMap(([a, b]) => [[a!, b!], [b!, a!]]));

/** Letters, with pairs such as "ch" that count as one consonant kept together. */
export function toUnits(text: string): string[] {
  return text.match(/sh|ch|zh|kh|th|ph|ts|gh|dh|./g) ?? [];
}

function pickIndex(units: string[], allowed: (unit: string) => boolean, rng: Rng): number {
  const indexes = units.flatMap((unit, i) => (allowed(unit) ? [i] : []));

  return pickWeighted(indexes, () => 1, rng) ?? -1;
}

/** Applies one transformation. Returns the text unchanged if it has nothing to work on. */
export function applyTransformation(text: string, kind: Transformation, rng: Rng): string {
  const units = toUnits(text);

  if (kind === "reverse") {
    return units.reverse().join("");
  }

  if (kind === "consonant") {
    const i = pickIndex(units, (unit) => RELATED.has(unit), rng);

    return units.map((unit, j) => (j === i ? RELATED.get(unit)! : unit)).join("");
  }

  const i = pickIndex(units, (unit) => VOWELS.includes(unit), rng);
  // Not the vowel beside it either: "kai" shouldn't become "kaa".
  const taken = [units[i - 1], units[i], units[i + 1]];
  const vowel = pickWeighted(VOWELS.filter((v) => !taken.includes(v)), () => 1, rng);

  return units.map((unit, j) => (j === i ? vowel! : unit)).join("");
}

export function transformPart(text: string, rng: Rng): string {
  const kinds = Object.keys(TRANSFORM_WEIGHTS) as Transformation[];
  const kind = pickWeighted(kinds, (k) => TRANSFORM_WEIGHTS[k], rng)!;

  return applyTransformation(text, kind, rng);
}
