import { readFileSync } from "node:fs";
import { DATA_CONFIG, GROUP_IDS, type GroupId } from "@namegen/core";
import { describe, expect, it } from "vitest";
import heldBackJapanese from "../generated/holdout/japanese.json";
import heldBackSlavic from "../generated/holdout/slavic.json";
import slavic from "../generated/slavic.json";
import { buildGroup, holdBack } from "./group";
import { dataset, mergeGroups } from "./index";
import { parseCsv, toNameList, withoutShared, type Kind, type NameList } from "./sources";

const readList = (id: GroupId): NameList =>
  toNameList(parseCsv(readFileSync(new URL(`../raw/${id}.csv`, import.meta.url), "utf8")), id);

function cleanSlavic(): NameList {
  return withoutShared(readList("slavic"), GROUP_IDS.filter((id) => id !== "slavic").map(readList));
}

describe("generated data", () => {
  // Slavic doesn't depend on JMnedict, so it can be rebuilt anywhere.
  it("matches a fresh build", () => {
    const { used, heldBack } = holdBack(cleanSlavic());
    const minCount = DATA_CONFIG.minPartCountSmall;
    expect(buildGroup("slavic", used, { minCount, balanceKinds: false })).toEqual(slavic);
    expect(heldBack).toEqual(heldBackSlavic);
  });

  it("has at least 100 parts per group, all of 2-4 letters", () => {
    for (const id of ["slavic", "japanese"] as const) {
      const uses = ["start", "mid", "end"] as const;
      const parts = dataset.parts.filter((part) => uses.some((use) => part.weights[use][id] > 0));
      expect(parts.length).toBeGreaterThanOrEqual(100);
      expect(parts.every((part) => /^[a-z]{2,4}$/.test(part.text))).toBe(true);
      for (const use of uses) {
        expect(parts.reduce((sum, part) => sum + part.weights[use][id], 0)).toBeCloseTo(1, 3);
      }
    }
  });

  it("keeps other groups' names out of the Slavic list", () => {
    const names = cleanSlavic();
    expect(names.has("ahmed")).toBe(false);
    expect(heldBackJapanese.some((name) => names.has(name))).toBe(false);
  });
});

describe("holdBack", () => {
  const list = (names: string[]): NameList => new Map(names.map((n) => [n, new Set<Kind>(["given"])]));

  it("keeps 20% apart, whatever the order of the source", () => {
    const names = Array.from({ length: 50 }, (_, i) => `n${i}`);
    const a = holdBack(list(names));
    const b = holdBack(list([...names].reverse()));
    expect(a.heldBack).toHaveLength(10);
    expect(a.heldBack).toEqual(b.heldBack);
    expect(a.heldBack.some((name) => a.used.has(name))).toBe(false);
  });
});

describe("buildGroup", () => {
  const options = { minCount: 2, balanceKinds: false };

  it("allows a part only where it was seen often enough", () => {
    const names: NameList = new Map(
      ["kota", "kori", "miko"].map((n) => [n, new Set<Kind>(["given"])]),
    );
    const { parts, triples } = buildGroup("japanese", names, options);
    expect(parts).toEqual([{ text: "ko", weights: { start: 1 } }]);
    expect(triples["^ko"]).toBe(2);
  });

  it("gives each kind of name the same total weight", () => {
    const names: NameList = new Map([
      ["kota", new Set<Kind>(["given"])],
      ["miri", new Set<Kind>(["place"])],
      ["mira", new Set<Kind>(["place"])],
    ]);
    const { triples } = buildGroup("japanese", names, { ...options, balanceKinds: true });
    expect(triples["^ko"]).toBeCloseTo(triples["^mi"]!);
  });
});

it("mergeGroups joins a part that two groups share", () => {
  const { parts } = mergeGroups([
    { id: "slavic", parts: [{ text: "ko", weights: { end: 0.5 } }], triples: {} },
    { id: "japanese", parts: [{ text: "ko", weights: { start: 0.2 } }], triples: {} },
  ]);
  expect(parts).toHaveLength(1);
  expect(parts[0]!.weights.end).toMatchObject({ slavic: 0.5, japanese: 0 });
  expect(parts[0]!.weights.start).toMatchObject({ slavic: 0, japanese: 0.2 });
});
