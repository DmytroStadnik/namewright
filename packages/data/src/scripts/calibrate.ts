import { CALIBRATION_CONFIG, createRng, createScorer, GROUP_IDS, SCORE_CONFIG, type Dataset, type GroupId } from "@namegen/core";
import { pairsOf, pickGroups } from "../scoring/compare";
import { evaluate, percent } from "../scoring/evaluate";
import { buildGroup, holdBack, shuffle } from "../parts/group";
import { loadNames } from "../sources/load";
import { groupRules } from "../language/rules";

/** Compares scoring settings by cross-validation. The held-back names are never used. */
const { folds, seed, sample, sharpnessSteps, neighbourSteps, minShare } = CALIBRATION_CONFIG;

const groups = (await loadNames()).map(({ id, names, options }) => {
  const { used } = holdBack(names);

  return { id, used, options, order: shuffle([...used.keys()].sort(), createRng(seed)) };
});

const rounds = Array.from({ length: folds }, (_, fold) => {
  const model: Dataset["groups"] = {};
  const tests = {} as Record<GroupId, string[]>;

  for (const { id, used, options, order } of groups) {
    const left = order.filter((_, i) => i % folds === fold);
    const skip = new Set(left);
    const rest = new Map([...used].filter(([name]) => !skip.has(name)));

    model[id] = { id, triples: buildGroup(id, rest, options).triples, ...groupRules[id] };
    tests[id] = left.slice(0, sample);
  }

  return { model, tests };
});

/** Average results of each group when compared with the given ones. */
function measure(ids: readonly GroupId[], settings: { neighbour: number; sharpness: number }) {
  const runs = rounds.map(({ model, tests }) => {
    const scorer = createScorer(pickGroups(model, ids), { ...SCORE_CONFIG, ...settings });

    return ids.map((id) => evaluate(scorer, id, tests[id]));
  });

  return ids.map((id, g) => {
    const mean = (key: "correct" | "ownShare") =>
      runs.reduce((sum, run) => sum + run[g]![key], 0) / runs.length;

    return { id, correct: mean("correct"), ownShare: mean("ownShare") };
  });
}

for (const neighbour of neighbourSteps) {
  let best: number | undefined;

  for (const sharpness of sharpnessSteps) {
    const pairs = pairsOf(GROUP_IDS).flatMap((pair) =>
      measure(pair, { neighbour, sharpness }).map((r) => ({
        ...r,
        label: `${r.id} against ${pair.find((id) => id !== r.id)}`,
      })),
    );
    const correct = pairs.reduce((a, b) => (b.correct < a.correct ? b : a));
    const share = pairs.reduce((a, b) => (b.ownShare < a.ownShare ? b : a));

    if (share.ownShare >= minShare) {
      best ??= sharpness;
    }

    const all = measure(GROUP_IDS, { neighbour, sharpness });

    console.log(
      `neighbour ${neighbour} k ${String(sharpness).padEnd(4)} ` +
      `worst pair: highest ${percent(correct.correct)} (${correct.label}), ` +
      `share ${percent(share.ownShare)} (${share.label}) | ` +
      `all groups: ${all.map((r) => `${r.id} ${percent(r.correct)}/${percent(r.ownShare)}`).join(" ")}`,
    );
  }

  console.log(best ? `-> lowest k with every pair at ${percent(minShare)}: ${best}` : `-> no k reaches ${percent(minShare)}`);
}

console.log(`In config.ts: neighbour ${SCORE_CONFIG.neighbour}, k ${SCORE_CONFIG.sharpness}`);
