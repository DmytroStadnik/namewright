import { GENERATE_CONFIG, REALISM_CONFIG } from "./config";
import { buildCandidate, capitalize, preparePools, type PartPools } from "./generate";
import { realismLevel } from "./realism";
import { repairName } from "./repair";
import { createRng, type Rng } from "./rng";
import { createScorer, driftBetween, strongestGroup, type Scorer } from "./score";
import { GROUP_IDS, type Dataset, type GeneratedName, type GroupId, type Mix, type Segment, type Settings } from "./types";

type Ranked = GeneratedName & { rank: number };

/** True if one added, removed or changed letter at most separates the two. */
export function isNearDuplicate(a: string, b: string): boolean {
  const [short, long] = a.length <= b.length ? [a, b] : [b, a];

  if (long.length - short.length > 1) {
    return false;
  }

  let start = 0;

  while (start < short.length && short[start] === long[start]) {
    start++;
  }

  const skip = long.length === short.length ? 1 : 0;

  return short.slice(start + skip) === long.slice(start + 1);
}

function toSegments(prefix: string, body: string, owners: number[]): Segment[] {
  const segments: Segment[] = prefix ? [{ text: prefix, part: 0 }] : [];

  Array.from(body).forEach((letter, i) => {
    const last = segments.at(-1);

    if (i > 0 && last?.part === owners[i]) {
      last!.text += letter;
    } else {
      segments.push({ text: letter, part: owners[i]! });
    }
  });

  return segments;
}

/** Builds, repairs and scores one name. Returns undefined if it isn't good enough. */
function tryName(
  dataset: Dataset,
  settings: Settings,
  scorer: Scorer,
  rng: Rng,
  pools: PartPools,
): Ranked | undefined {
  const level = realismLevel(settings.realism);
  const { prefix, body, owners, parts } = buildCandidate(dataset, settings, rng, pools);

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

  if (broken && !level.keepBroken) {
    return undefined;
  }

  const finished = capitalize(repaired.text);
  const full = prefix + finished;
  const measuredMix = scorer.measure(full);
  const drift = driftBetween(measuredMix, settings.mix);
  const single = GROUP_IDS.some((id) => settings.mix[id] === 1);
  const { maxDrift, driftWeight } = single
    ? REALISM_CONFIG.singleGroup
    : { maxDrift: level.maxDrift, driftWeight: 1 };

  if (drift > maxDrift) {
    return undefined;
  }

  const rank = driftWeight * drift - level.familiarity * scorer.familiarity(full, settings.mix);
  const segments = toSegments(prefix, finished, repaired.owners);

  return { text: full, parts, segments, measuredMix, drift, edits, rank };
}

/** How many names of one list may share something. */
type Limits = { start: number; ending: number; letters: number; prefixed: number; prefix: number };

/** What a name could share with others, with the limit for each. */
function repeatsOf({ text, parts }: Ranked, limits: Limits): [string, number][] {
  const first = parts[0]!;
  const opening = text.replace(/^.*[ -]/, "").slice(0, 2).toLowerCase();
  const repeats: [string, number][] = [
    [`start ${opening}`, limits.start],
    [`ending ${parts.at(-1)}`, limits.ending],
    [`letters ${text.slice(-2).toLowerCase()}`, limits.letters],
  ];

  if (/[ -]$/.test(first)) {
    repeats.push(["prefixed", limits.prefixed], [`prefix ${first}`, limits.prefix]);
  }

  return repeats;
}

/** Takes the best names that differ enough, within the limits for repetition. */
function pickBest(
  pool: Ranked[],
  count: number,
  limits: Limits,
  isDuplicate = isNearDuplicate,
): Ranked[] {
  const best: Ranked[] = [];
  const uses = new Map<string, number>();

  for (const name of pool) {
    if (best.length === count) {
      break;
    }

    const repeats = repeatsOf(name, limits);

    if (repeats.some(([what, most]) => (uses.get(what) ?? 0) >= most)) {
      continue;
    }

    const text = name.text.toLowerCase();

    if (best.some((other) => isDuplicate(other.text.toLowerCase(), text))) {
      continue;
    }

    best.push(name);

    for (const [what] of repeats) {
      uses.set(what, (uses.get(what) ?? 0) + 1);
    }
  }

  return best;
}

/**
 * A blend is only compared with its own groups: how Norse a Slavic and Japanese name sounds
 * doesn't matter. A single group is compared with each other group in turn, and the closest
 * rival counts. That way the result doesn't sink with every group that gets added.
 */
export function scorerFor({ groups }: Dataset, mix: Mix): Scorer {
  const ids = GROUP_IDS.filter((id) => groups[id]);
  const pick = (chosen: GroupId[]) =>
    createScorer(Object.fromEntries(chosen.map((id) => [id, groups[id]])));
  const chosen = ids.filter((id) => mix[id] > 0);
  const [only] = chosen;

  if (!only) {
    return createScorer(groups);
  }

  const alone = pick(chosen);

  if (chosen.length > 1 || ids.length === 1) {
    return alone;
  }

  const pairs = ids.filter((id) => id !== only).map((rival) => pick([only, rival]));

  return {
    measure: (name) =>
      pairs
        .map((pair) => pair.measure(name))
        .reduce((lowest, next) => (next[only] < lowest[only] ? next : lowest)),
    familiarity: alone.familiarity,
  };
}

/**
 * The whole pipeline: up to `settings.count` names, best first.
 * The same settings and seed give the same names.
 */
export function generateNames(dataset: Dataset, settings: Settings): GeneratedName[] {
  const { count, length, locked, seed } = settings;
  const { batchSize, maxBatches, partCount } = GENERATE_CONFIG;
  const rng = createRng(seed);
  const pools = preparePools(dataset, settings.mix);
  const scorer = scorerFor(dataset, settings.mix);
  const affixLocked = locked.some(
    (lock) => lock.index === partCount[length] - 1 || /[ -]$/.test(lock.text),
  );
  const share = (part: number) => Math.ceil(count * part);
  const noLimits: Limits = {
    start: count,
    ending: count,
    letters: count,
    prefixed: count,
    prefix: count,
  };
  const limits: Limits = affixLocked
    ? noLimits
    : {
        start: locked.some((lock) => lock.index === 0)
          ? count
          : share(GENERATE_CONFIG.sameStartShare),
        ending: share(GENERATE_CONFIG.sameEndingShare),
        letters: share(GENERATE_CONFIG.sameLettersShare),
        prefixed: share(GENERATE_CONFIG.prefixShare),
        prefix: share(GENERATE_CONFIG.samePrefixShare),
      };

  const pool: Ranked[] = [];
  let best: Ranked[] = [];

  for (let batch = 0; batch < maxBatches && best.length < count; batch++) {
    for (let i = 0; i < batchSize; i++) {
      const name = tryName(dataset, settings, scorer, rng, pools);

      if (name) {
        pool.push(name);
      }
    }

    pool.sort((a, b) => a.rank - b.rank || (a.text < b.text ? -1 : 1));
    best = pickBest(pool, count, limits);
  }

  // Repetition is better than a short list.
  if (best.length < count) {
    best = pickBest(pool, count, noLimits);
  }

  // With locked parts, similar names are often all there is.
  if (best.length < count && locked.length > 0) {
    best = pickBest(pool, count, noLimits, (a, b) => a === b);
  }

  return best.map(({ rank: _, ...name }) => name);
}
