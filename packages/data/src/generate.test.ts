import { buildCandidates, type Mix } from "@namegen/core";
import { expect, it } from "vitest";
import { dataset } from "./index";

const mixes: Mix[] = [
  { slavic: 1, norse: 0, japanese: 0, arabic: 0 },
  { slavic: 0, norse: 0, japanese: 1, arabic: 0 },
  { slavic: 0.6, norse: 0, japanese: 0.4, arabic: 0 },
];

it("real data gives only a-z names, each with a capital", () => {
  for (const mix of mixes) {
    for (const type of ["character", "clan", "place", "word"] as const) {
      const names = buildCandidates(dataset, {
        mix, type, length: "medium", sound: "neutral", realism: 50, locked: [], seed: 7, count: 100,
      });
      expect(names).toHaveLength(100);
      expect(names.filter(({ text }) => !/^[A-Z][a-z]+$/.test(text))).toEqual([]);
    }
  }
});
