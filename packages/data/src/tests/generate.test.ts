import { perGroup, driftBetween, generateNames, GROUP_IDS, realismLevel, type Mix, type Settings } from "@namegen/core";
import { describe, expect, it } from "vitest";
import { dataset } from "../index";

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

      if (names.length === 10) {
        full++;
      }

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
    ["Celtic", { celtic: 1 }],
    ["Finnish", { finnish: 1 }],
    ["Spanish", { spanish: 1 }],
    ["Basque", { basque: 1 }],
    ["Turkish", { turkish: 1 }],
    ["Luganda", { luganda: 1 }],
    ["Yoruba", { yoruba: 1 }],
    ["French", { french: 1 }],
    ["French and Norse", { french: 0.6, norse: 0.4 }],
    ["Hebrew", { hebrew: 1 }],
    ["Korean", { korean: 1 }],
    ["Korean and Japanese", { korean: 0.6, japanese: 0.4 }],
    ["Hebrew and Norse", { hebrew: 0.6, norse: 0.4 }],
    ["Celtic and Finnish", { celtic: 0.6, finnish: 0.4 }],
    ["Spanish and Latin", { spanish: 0.6, latin: 0.4 }],
    ["Luganda and Slavic", { luganda: 0.6, slavic: 0.4 }],
    ["Yoruba and Norse", { yoruba: 0.6, norse: 0.4 }],
    ["Turkish, Basque, Luganda and Celtic", { turkish: 0.25, basque: 0.25, luganda: 0.25, celtic: 0.25 }],
    ["an even four-way mix", { slavic: 0.25, norse: 0.25, japanese: 0.25, arabic: 0.25 }],
  ])("fill the list for %s", (_, shares) => {
    const mix = perGroup(shares);

    for (const type of ["character", "clan", "place"] as const) {
      let full = 0;

      for (let seed = 1; seed <= 20; seed++) {
        const names = generateNames(dataset, { ...base, mix, type, seed });

        if (names.length === 10) {
          full++;
        }

        // Letters only, plus a space or hyphen from a prefix.
        for (const { text } of names) {
          expect(text).toMatch(/^([A-Z][a-z]+ |al-)?[A-Z][a-z]+$/);
        }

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

  it.each<[string, Partial<Mix>]>([
    ["Greek, Latin and Arabic", { greek: 0.33, latin: 0.34, arabic: 0.33 }],
    ["Latin", { latin: 1 }],
    ["Arabic", { arabic: 1 }],
  ])("have at most 3 prefixes in 10, all different, for %s", (_, shares) => {
    for (const type of ["clan", "place"] as const) {
      for (const realism of [10, 50, 90]) {
        for (let seed = 1; seed <= 6; seed++) {
          const mix = perGroup(shares);
          const names = generateNames(dataset, { ...base, mix, type, realism, seed });
          const prefixes = names.flatMap(({ text }) => /^.*[ -]/.exec(text) ?? []);

          expect(names).toHaveLength(10);
          expect(prefixes.length).toBeLessThanOrEqual(3);
          expect(new Set(prefixes).size).toBe(prefixes.length);
        }
      }
    }
  });

  it.each(GROUP_IDS)("rarely repeat between lists for %s alone", (id) => {
    const mix = perGroup({ [id]: 1 });
    const texts: string[] = [];

    for (let seed = 1; seed <= 25; seed++) {
      const list = generateNames(dataset, { ...base, mix, seed }).map(({ text }) => text);
      const starts = list.map((text) => text.slice(0, 2));

      expect(list).toHaveLength(10);

      for (const start of starts) {
        expect(starts.filter((other) => other === start).length).toBeLessThanOrEqual(2);
      }

      texts.push(...list);
    }

    expect(new Set(texts).size / texts.length).toBeGreaterThan(0.85);
  });

  it("changes clearly between low and high realism", () => {
    const names = (realism: number) =>
      generateNames(dataset, { ...base, realism }).map((n) => n.text);
    const strange = new Set(names(10));

    expect(names(90).filter((name) => strange.has(name)).length).toBeLessThanOrEqual(3);
  });
});
