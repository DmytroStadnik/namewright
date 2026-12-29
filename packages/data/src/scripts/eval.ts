import { createScorer, GROUP_IDS } from "@namegen/core";
import { pairsOf, pickGroups, TARGETS } from "../scoring/compare";
import { evaluate, percent } from "../scoring/evaluate";
import { heldBack } from "../scoring/heldBack";
import { dataset } from "../index";

const verdict = (value: number, target: number) => (value >= target ? "ok" : "MISSED");

console.log(`== pairs (targets: highest ${percent(TARGETS.pair.correct)}, own share ${percent(TARGETS.pair.ownShare)})`);

for (const pair of pairsOf(GROUP_IDS)) {
  const scorer = createScorer(pickGroups(dataset.groups, pair));

  for (const id of pair) {
    const { correct, ownShare } = evaluate(scorer, id, heldBack[id]);
    const label = `${id} against ${pair.find((other) => other !== id)}`;

    console.log(
      `${label.padEnd(26)} highest ${percent(correct)} ${verdict(correct, TARGETS.pair.correct)}, ` +
      `own share ${percent(ownShare)} ${verdict(ownShare, TARGETS.pair.ownShare)}`,
    );
  }
}

console.log(`\n== all groups (target: highest ${percent(TARGETS.all.correct)})`);

const scorer = createScorer(dataset.groups);

for (const id of GROUP_IDS) {
  const { correct, ownShare, misses } = evaluate(scorer, id, heldBack[id]);

  console.log(
    `${id}, ${heldBack[id].length} names: highest ${percent(correct)} ` +
    `${verdict(correct, TARGETS.all.correct)}, own share ${percent(ownShare)}`,
  );

  console.log(`  worst misses: ${misses.slice(0, 10).map((m) => `${m.name} ${percent(m.share)}`).join(", ")}`);
}
