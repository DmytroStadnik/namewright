import { DATA_CONFIG, type GroupId } from "@namegen/core";

/** Pairs that count as one consonant and are never cut. */
const UNIT = /sh|ch|zh|kh|th|ts|./g;
const VOWELS = new Set(["a", "e", "i", "o", "u"]);

/** Consonant groups that may open a syllable. A single consonant always may. */
const SLAVIC_ONSETS = new Set(
  (
    "sk st sl sm sn sp sv sr zd zl zm zn zv zr br bl dr gr gl gn kr kl kv kn pr pl tr tv vl vr " +
    "khr khl khv ml mr shk sht shl shm shn shp shv zhd chr str skr spr spl skl skv stv zdr"
  ).split(" "),
);

function mayOpenSyllable(units: string[], group: GroupId): boolean {
  if (units.length <= 1) return true;
  // A y before a vowel belongs to the consonant in front of it, as in "nya".
  if (units.at(-1) === "y") return units.length === 2 || mayOpenSyllable(units.slice(0, -1), group);
  return group === "slavic" && SLAVIC_ONSETS.has(units.join(""));
}

function findVowels(units: string[]): boolean[] {
  return units.map((unit, i) => {
    if (VOWELS.has(unit)) return true;
    // Elsewhere y is a consonant: "yana", "sergey".
    return unit === "y" && !VOWELS.has(units[i - 1] ?? "") && !VOWELS.has(units[i + 1] ?? "");
  });
}

/** "ou" and "uu" are one long vowel in Japanese, but not in "inoue". */
function isLongVowel(units: string[], i: number): boolean {
  if (units[i + 1] !== "u") return false;
  return units[i] === "u" || (units[i] === "o" && units[i + 2] !== "e");
}

/**
 * Joins single letters to a neighbour: the next one if it is single too ("ino-ue"),
 * otherwise the one before if the result isn't too long.
 */
function mergeSingles(syllables: string[]): string[] {
  const parts = [...syllables];
  for (let i = 0; i < parts.length && parts.length > 1; ) {
    const part = parts[i]!;
    if (part.length > 1) {
      i++;
      continue;
    }
    const before = parts[i - 1];
    const after = parts[i + 1];
    const useBefore =
      before !== undefined &&
      after?.length !== 1 &&
      (after === undefined || before.length < DATA_CONFIG.maxPartLength || after.length >= DATA_CONFIG.maxPartLength);
    if (useBefore) parts.splice(i - 1, 2, before + part);
    else parts.splice(i, 2, part + after!);
  }
  return parts;
}

/**
 * Cuts a converted name at syllable boundaries. Joining the result gives the name back.
 * A syllable can be longer than a part may be; the caller skips those.
 */
export function splitName(name: string, group: GroupId): string[] {
  const units = name.match(UNIT) ?? [];
  const vowels = findVowels(units);
  const cuts: number[] = [];
  let last = -1;
  for (let i = 0; i < units.length; i++) {
    if (!vowels[i]) continue;
    if (last >= 0) {
      let cut = last + 1;
      while (cut < i && !mayOpenSyllable(units.slice(cut, i), group)) cut++;
      cuts.push(cut);
    }
    if (group === "japanese" && isLongVowel(units, i)) i++;
    last = i;
  }
  const edges = [0, ...cuts, units.length];
  const syllables = edges.slice(1).map((end, i) => units.slice(edges[i], end).join(""));
  return mergeSingles(syllables.filter((s) => s !== ""));
}
