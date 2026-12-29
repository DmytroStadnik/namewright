import { describe, expect, it } from "vitest";
import { isNearDuplicate } from "./rank";
import { affixChance, realismLevel, transformChance } from "./realism";
import type { Settings } from "./types";

it.each([
  ["mira", "mira", true],
  ["mira", "mara", true],
  ["mira", "mirna", true],
  ["mira", "ira", true],
  ["mira", "mirako", false],
  ["mira", "rima", false],
])("isNearDuplicate(%s, %s) is %s", (a, b, expected) => {
  expect(isNearDuplicate(a, b)).toBe(expected);
  expect(isNearDuplicate(b, a)).toBe(expected);
});

describe("realism", () => {
  const settings = (realism: number, changes: Partial<Settings> = {}) =>
    ({ realism, type: "clan", sound: "masculine", ...changes }) as Settings;

  it("has the three ranges of the spec", () => {
    expect([0, 33, 34, 66, 67, 100].map((r) => realismLevel(r).maxDrift))
      .toEqual([30, 30, 20, 20, 25, 25]);

    expect(realismLevel(33.4).maxEdits).toBe(1);
  });

  it("sets the chances", () => {
    expect([0, 50, 100].map((r) => transformChance(settings(r)))).toEqual([0.5, 0.25, 0]);
    expect(affixChance(settings(0))).toBeCloseTo(0.3);
    expect(affixChance(settings(100))).toBeCloseTo(0.95);
    expect(affixChance(settings(100, { type: "character", sound: "neutral" }))).toBeCloseTo(0.285);
    expect(affixChance(settings(100, { type: "word" }))).toBe(0);
  });
});
