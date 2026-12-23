import { createScorer, type GroupId } from "@namegen/core";
import { expect, it } from "vitest";
import japanese from "../generated/holdout/japanese.json";
import slavic from "../generated/holdout/slavic.json";
import { evaluate } from "./evaluate";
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

it.each<[GroupId, string[]]>([
  ["slavic", slavic],
  ["japanese", japanese],
])("held-back %s names reach the targets of step 3", (id, names) => {
  const { correct, ownShare } = evaluate(createScorer(dataset.groups), id, names);
  expect(correct).toBeGreaterThanOrEqual(0.85);
  expect(ownShare).toBeGreaterThanOrEqual(0.8);
});
