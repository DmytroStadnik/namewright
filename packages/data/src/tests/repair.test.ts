import { perGroup, generateNames, repairName, type RepairOptions, type Settings } from "@namegen/core";
import { describe, expect, it } from "vitest";
import { dataset } from "../index";

const { japanese, slavic } = dataset.groups;
const repair = (name: string, options: Partial<RepairOptions> = {}) =>
  repairName(name, japanese!, { softRules: false, maxEdits: 3, ...options });

describe("repairName", () => {
  it("fixes the example of the spec in two edits", () => {
    expect(repair("kastmori", { maxEdits: 2 })).toMatchObject({ text: "kasutomori", edits: 2, broken: false });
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
    mix: perGroup({ slavic: 1 }),
    type: "character", length: "medium", sound: "masculine",
    realism: 90, locked: [], seed: 1, count: 10,
  };

  it("repeats the same names for the same seed", () => {
    expect(generateNames(dataset, base)).toEqual(generateNames(dataset, base));
  });

  it("reports which letters belong to which part", () => {
    for (const realism of [10, 50, 90]) {
      const mix = perGroup({ japanese: 1 });

      for (const name of generateNames(dataset, { ...base, realism, mix })) {
        expect(name.segments.map((s) => s.text).join("")).toBe(name.text);
        expect(name.segments.map((s) => s.part)).toEqual(name.parts.map((_, i) => i));
      }
    }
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

  it("fills the list when only one part is free", () => {
    const locked = [{ index: 0, text: "ma" }, { index: 2, text: "na" }];
    const mix = perGroup({ slavic: 0.6, japanese: 0.4 });
    const names = generateNames(dataset, { ...base, realism: 50, mix, locked });

    expect(names).toHaveLength(10);
    expect(new Set(names.map((name) => name.text)).size).toBe(10);
  });

  it("doesn't limit a locked ending", () => {
    const names = generateNames(dataset, { ...base, locked: [{ index: 2, text: "slav" }] });

    expect(names).toHaveLength(10);
    expect(names.every(({ parts }) => parts[2] === "slav")).toBe(true);
  });
});
