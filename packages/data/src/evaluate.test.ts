import { createScorer, GROUP_IDS } from "@namegen/core";
import { expect, it } from "vitest";
import { pairsOf, pickGroups, TARGETS } from "./compare";
import { evaluate } from "./evaluate";
import { heldBack } from "./heldBack";
import { dataset } from "./index";

it("averages the results and lists the worst names first", () => {
  const mixes: Record<string, number> = { a: 0.9, b: 0.3, c: 0.6 };
  const scorer = {
    measure: (name: string) => ({ slavic: mixes[name]!, japanese: 1 - mixes[name]!, norse: 0, arabic: 0 }),
    familiarity: () => 0,
  };
  const result = evaluate(scorer, "slavic", ["a", "b", "c"]);
  expect(result.correct).toBeCloseTo(2 / 3);
  expect(result.ownShare).toBeCloseTo(0.6);
  expect(result.misses.map((m) => m.name)).toEqual(["b", "c", "a"]);
});

it.each(pairsOf(GROUP_IDS))("held-back %s and %s names reach the targets for pairs", (...pair) => {
  const scorer = createScorer(pickGroups(dataset.groups, pair));
  for (const id of pair) {
    const { correct, ownShare } = evaluate(scorer, id, heldBack[id]);
    expect(correct).toBeGreaterThanOrEqual(TARGETS.pair.correct);
    expect(ownShare).toBeGreaterThanOrEqual(TARGETS.pair.ownShare);
  }
});

it.each(GROUP_IDS)("held-back %s names stand out among all four groups", (id) => {
  const { correct } = evaluate(createScorer(dataset.groups), id, heldBack[id]);
  expect(correct).toBeGreaterThanOrEqual(TARGETS.all.correct);
});
