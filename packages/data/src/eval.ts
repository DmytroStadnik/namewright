import { createScorer, type GroupId } from "@namegen/core";
import japanese from "../generated/holdout/japanese.json";
import slavic from "../generated/holdout/slavic.json";
import { evaluate, percent } from "./evaluate";
import { dataset } from "./index";

const TARGET = { correct: 0.85, ownShare: 0.8 };
const heldBack: Partial<Record<GroupId, string[]>> = { slavic, japanese };

const scorer = createScorer(dataset.groups);
const verdict = (value: number, target: number) => (value >= target ? "ok" : "MISSED");

for (const [id, names] of Object.entries(heldBack) as [GroupId, string[]][]) {
  const { correct, ownShare, misses } = evaluate(scorer, id, names);
  console.log(`\n== ${id}, ${names.length} held-back names`);
  console.log(`own group highest ${percent(correct)} (target ${percent(TARGET.correct)}, ${verdict(correct, TARGET.correct)})`);
  console.log(`average own share ${percent(ownShare)} (target ${percent(TARGET.ownShare)}, ${verdict(ownShare, TARGET.ownShare)})`);
  console.log(`worst misses: ${misses.slice(0, 10).map((m) => `${m.name} ${percent(m.share)}`).join(", ")}`);
}
