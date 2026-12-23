import { GENERATE_CONFIG } from "./config";
import { buildCandidate, capitalize } from "./generate";
import { realismLevel } from "./realism";
import { repairName } from "./repair";
import { createRng } from "./rng";
import { createScorer, driftBetween, strongestGroup, type Scorer } from "./score";
import { GROUP_IDS, type Dataset, type GeneratedName, type Mix, type Segment, type Settings } from "./types";

type Ranked = GeneratedName & { rank: number };

/** True if one added, removed or changed letter at most separates the two. */
export function isNearDuplicate(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];
  if (long.length - short.length > 1) return false;
  let start = 0;
  while (start < short.length && short[start] === long[start]) start++;
  const skip = long.length === short.length ? 1 : 0;
  return short.slice(start + skip) === long.slice(start + 1);
}

function toSegments(prefix: string, body: string, owners: number[]): Segment[] {
  const segments: Segment[] = prefix ? [{ text: prefix, part: 0 }] : [];
  Array.from(body).forEach((letter, i) => {
    const last = segments.at(-1);
    if (i > 0 && last?.part === owners[i]) last!.text += letter;
    else segments.push({ text: letter, part: owners[i]! });
  });
  return segments;
}

/** Builds, repairs and scores one name. Returns undefined if it isn't good enough. */
function tryName(
  dataset: Dataset,
  settings: Settings,
  scorer: Scorer,
  rng: ReturnType<typeof createRng>,
): Ranked | undefined {
  const level = realismLevel(settings.realism);
  const { prefix, body, owners, parts } = buildCandidate(dataset, settings, rng);

  // Only the chosen groups may repair a name.
  const measured = scorer.measure(prefix + body);
  const chosen = Object.fromEntries(
    GROUP_IDS.map((id) => [id, settings.mix[id] > 0 ? measured[id] : 0]),
  ) as Mix;
  const group = dataset.groups[strongestGroup(chosen)];
  const repaired = group
    ? repairName(body, group, {
        softRules: level.softRules,
        maxEdits: level.maxEdits,
        owners,
        locked: new Set(settings.locked.map((lock) => lock.index)),
      })
    : { text: body, edits: 0, owners, broken: false };
  const { edits, broken } = repaired;
  if (broken && !level.keepBroken) return undefined;

  const finished = capitalize(repaired.text);
  const full = prefix + finished;
  const measuredMix = scorer.measure(full);
  const drift = driftBetween(measuredMix, settings.mix);
  if (drift > level.maxDrift) return undefined;
  const rank = drift - level.familiarity * scorer.familiarity(full, settings.mix);
  const segments = toSegments(prefix, finished, repaired.owners);
  return { text: full, parts, segments, measuredMix, drift, edits, rank };
}

/** Takes the best names that differ enough, with at most `sameEnding` per last part. */
function pickBest(
  pool: Ranked[],
  count: number,
  sameEnding: number,
  isDuplicate = isNearDuplicate,
): Ranked[] {
  const best: Ranked[] = [];
  const endings = new Map<string, number>();
  for (const name of pool) {
    if (best.length === count) break;
    const ending = name.parts.at(-1)!;
    const used = endings.get(ending) ?? 0;
    if (used >= sameEnding) continue;
    const text = name.text.toLowerCase();
    if (best.some((other) => isDuplicate(other.text.toLowerCase(), text))) continue;
    best.push(name);
    endings.set(ending, used + 1);
  }
  return best;
}

/**
 * The whole pipeline: up to `settings.count` names, best first.
 * The same settings and seed give the same names.
 */
export function generateNames(dataset: Dataset, settings: Settings): GeneratedName[] {
  const { count, length, locked, seed } = settings;
  const { batchSize, maxBatches, partCount, sameEndingShare } = GENERATE_CONFIG;
  const rng = createRng(seed);
  const scorer = createScorer(dataset.groups);
  const endingLocked = locked.some((lock) => lock.index === partCount[length] - 1);
  const sameEnding = endingLocked ? count : Math.ceil(count * sameEndingShare);

  const pool: Ranked[] = [];
  let best: Ranked[] = [];
  for (let batch = 0; batch < maxBatches && best.length < count; batch++) {
    for (let i = 0; i < batchSize; i++) {
      const name = tryName(dataset, settings, scorer, rng);
      if (name) pool.push(name);
    }
    pool.sort((a, b) => a.rank - b.rank || (a.text < b.text ? -1 : 1));
    best = pickBest(pool, count, sameEnding);
  }
  // Repeated endings are better than a short list.
  if (best.length < count) best = pickBest(pool, count, count);
  // With locked parts, similar names are often all there is.
  if (best.length < count && locked.length > 0) {
    best = pickBest(pool, count, count, (a, b) => a === b);
  }
  return best.map(({ rank: _, ...name }) => name);
}
