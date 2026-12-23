import { generateNames, repairName, type RepairOptions, type Settings } from "@namegen/core";
import { describe, expect, it } from "vitest";
import { dataset } from "./index";

const { japanese, slavic } = dataset.groups;
const repair = (name: string, options: Partial<RepairOptions> = {}) =>
  repairName(name, japanese!, { softRules: false, maxEdits: 3, ...options });

describe("repairName", () => {
  it("fixes the example of the spec in two edits", () => {
    expect(repair("kastmori", { maxEdits: 2 })).toEqual({ text: "kasutomori", edits: 2, broken: false });
  });

  it("stops at the edit limit and reports what is left", () => {
    expect(repair("kastmori", { maxEdits: 1 })).toMatchObject({ edits: 1, broken: true });
  });

  it("applies soft rules only when asked", () => {
    expect(repair("viko").text).toBe("viko");
    expect(repair("viko", { softRules: true }).text).toBe("biko");
  });

  it("spends its edits outside locked parts first", () => {
    // "lina" + "lo", with the first part locked.
    const locked = { owners: [0, 0, 0, 0, 1, 1], locked: new Set([0]) };
    expect(repair("linalo", { maxEdits: 1, ...locked }).text).toBe("linaro");
    expect(repair("linalo", { maxEdits: 2, ...locked }).text).toBe("rinaro");
  });

  it("reports too many consonants in a row", () => {
    expect(repairName("borstvka", slavic!, { softRules: false, maxEdits: 3 }).broken).toBe(true);
    expect(repairName("borstka", slavic!, { softRules: false, maxEdits: 3 }).broken).toBe(false);
  });
});

describe("generateNames", () => {
  const base: Settings = {
    mix: { slavic: 1, norse: 0, japanese: 0, arabic: 0 },
    type: "character", length: "medium", sound: "masculine",
    realism: 90, locked: [], seed: 1, count: 10,
  };

  it("repeats the same names for the same seed", () => {
    expect(generateNames(dataset, base)).toEqual(generateNames(dataset, base));
  });

  it("uses each ending at most 3 times in 10", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const counts = new Map<string, number>();
      for (const { parts } of generateNames(dataset, { ...base, seed })) {
        counts.set(parts.at(-1)!, (counts.get(parts.at(-1)!) ?? 0) + 1);
      }
      expect(Math.max(...counts.values())).toBeLessThanOrEqual(3);
    }
  });

  it("doesn't limit a locked ending", () => {
    const names = generateNames(dataset, { ...base, locked: [{ index: 2, text: "slav" }] });
    expect(names).toHaveLength(10);
    expect(names.every(({ parts }) => parts[2] === "slav")).toBe(true);
  });
});
