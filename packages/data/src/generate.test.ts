import { perGroup, driftBetween, generateNames, realismLevel, type Mix, type Settings } from "@namegen/core";
import { describe, expect, it } from "vitest";
import { dataset } from "./index";

const mixOf = (slavic: number): Mix => perGroup({ slavic, japanese: 1 - slavic });

const base: Settings = {
  mix: mixOf(0.6), type: "character", length: "medium", sound: "neutral",
  realism: 50, locked: [], seed: 1, count: 10,
};

describe("generated names", () => {
  it("contain only a-z, each with a capital", () => {
    for (const slavic of [0, 0.6, 1]) {
      for (const type of ["character", "clan", "place", "word"] as const) {
        for (const realism of [0, 50, 100]) {
          const names = generateNames(dataset, { ...base, mix: mixOf(slavic), type, realism });
          expect(names).toHaveLength(10);
          expect(names.filter(({ text }) => !/^[A-Z][a-z]+$/.test(text))).toEqual([]);
        }
      }
    }
  });

  it.each([10, 50, 90])("at realism %i stay within the limits, 10 for at least 95 of 100 seeds", (realism) => {
    const { maxDrift, maxEdits } = realismLevel(realism);
    let full = 0;
    for (let seed = 1; seed <= 100; seed++) {
      const names = generateNames(dataset, { ...base, realism, seed });
      if (names.length === 10) full++;
      for (const { drift, edits, measuredMix } of names) {
        expect(drift).toBeLessThanOrEqual(maxDrift);
        expect(edits).toBeLessThanOrEqual(maxEdits);
        expect(drift).toBeCloseTo(driftBetween(measuredMix, base.mix));
      }
    }
    expect(full).toBeGreaterThanOrEqual(95);
  });

  it.each<[string, Partial<Mix>]>([
    ["Norse", { norse: 1 }],
    ["Arabic", { arabic: 1 }],
    ["Norse and Arabic", { norse: 0.6, arabic: 0.4 }],
    ["Anglo-Saxon", { anglosaxon: 1 }],
    ["Latin", { latin: 1 }],
    ["Greek", { greek: 1 }],
    ["Latin and Anglo-Saxon", { latin: 0.6, anglosaxon: 0.4 }],
    ["Greek and Japanese", { greek: 0.6, japanese: 0.4 }],
    ["an even four-way mix", { slavic: 0.25, norse: 0.25, japanese: 0.25, arabic: 0.25 }],
  ])("fill the list for %s", (_, shares) => {
    const mix = perGroup(shares);
    for (const type of ["character", "clan", "place"] as const) {
      let full = 0;
      for (let seed = 1; seed <= 20; seed++) {
        const names = generateNames(dataset, { ...base, mix, type, seed });
        if (names.length === 10) full++;
        // Letters only, plus a space or hyphen from a prefix.
        for (const { text } of names) expect(text).toMatch(/^([A-Z][a-z]+ |al-)?[A-Z][a-z]+$/);
        const prefixed = names.filter(({ text }) => text.startsWith("al-") || text.startsWith("Dar "));
        expect(prefixed.length).toBeLessThanOrEqual(6);
      }
      expect(full).toBeGreaterThanOrEqual(19);
    }
  });

  it("ends at most half of a Latin list in -us", () => {
    for (let seed = 1; seed <= 20; seed++) {
      const names = generateNames(dataset, { ...base, mix: perGroup({ latin: 1 }), seed });
      expect(names).toHaveLength(10);
      expect(names.filter(({ text }) => text.endsWith("us")).length).toBeLessThanOrEqual(5);
    }
  });

  it("changes clearly between low and high realism", () => {
    const names = (realism: number) => generateNames(dataset, { ...base, realism }).map((n) => n.text);
    const strange = new Set(names(10));
    expect(names(90).filter((name) => strange.has(name)).length).toBeLessThanOrEqual(3);
  });
});
