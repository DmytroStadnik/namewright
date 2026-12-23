import { CALIBRATION_CONFIG, createRng, createScorer, SCORE_CONFIG, type Dataset } from "@namegen/core";
import { evaluate, percent } from "./evaluate";
import { buildGroup, holdBack, shuffle } from "./group";
import { loadNames } from "./load";
import { groupRules } from "./rules";

/** Compares sharpness values by cross-validation. The held-back names are never used. */
const { folds, seed, sample, sharpnessSteps, minShare } = CALIBRATION_CONFIG;

const groups = (await loadNames()).map(({ id, names, options }) => {
  const { used } = holdBack(names);
  return { id, used, options, order: shuffle([...used.keys()].sort(), createRng(seed)) };
});

const rounds = Array.from({ length: folds }, (_, fold) => {
  const model: Dataset["groups"] = {};
  const tests = groups.map(({ id, used, options, order }) => {
    const left = order.filter((_, i) => i % folds === fold);
    const skip = new Set(left);
    const rest = new Map([...used].filter(([name]) => !skip.has(name)));
    model[id] = { id, triples: buildGroup(id, rest, options).triples, ...groupRules[id]! };
    return { id, names: left.slice(0, sample) };
  });
  return { model, tests };
});

let best: number | undefined;
for (const sharpness of sharpnessSteps) {
  const results = groups.map(({ id }, g) => {
    const parts = rounds.map(({ model, tests }) => {
      const { names } = tests[g]!;
      return { ...evaluate(createScorer(model, { ...SCORE_CONFIG, sharpness }), id, names), n: names.length };
    });
    const total = parts.reduce((sum, part) => sum + part.n, 0);
    const mean = (key: "correct" | "ownShare") =>
      parts.reduce((sum, part) => sum + part[key] * part.n, 0) / total;
    return { id, correct: mean("correct"), ownShare: mean("ownShare") };
  });
  if (results.every((r) => r.ownShare >= minShare)) best ??= sharpness;
  const text = results.map((r) => `${r.id} highest ${percent(r.correct)} share ${percent(r.ownShare)}`);
  console.log(`k ${String(sharpness).padEnd(5)} ${text.join(" | ")}`);
}
console.log(best ? `Lowest k with both shares at ${percent(minShare)}: ${best}` : "No k reaches the target");
console.log(`In config.ts: ${SCORE_CONFIG.sharpness}`);
