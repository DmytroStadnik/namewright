import { GROUP_IDS } from "@namegen/core";
import { describe, expect, it } from "vitest";
import anglosaxon from "../../generated/anglosaxon.json";
import arabic from "../../generated/arabic.json";
import celtic from "../../generated/celtic.json";
import finnish from "../../generated/finnish.json";
import spanish from "../../generated/spanish.json";
import basque from "../../generated/basque.json";
import french from "../../generated/french.json";
import turkish from "../../generated/turkish.json";
import luganda from "../../generated/luganda.json";
import yoruba from "../../generated/yoruba.json";
import greek from "../../generated/greek.json";
import latin from "../../generated/latin.json";
import hebrew from "../../generated/hebrew.json";
import korean from "../../generated/korean.json";
import norse from "../../generated/norse.json";
import slavic from "../../generated/slavic.json";
import { buildGroup, holdBack } from "../parts/group";
import { heldBack } from "../scoring/heldBack";
import { dataset, mergeGroups } from "../index";
import { loadNames } from "../sources/load";
import { soundsForeign, type Kind, type NameList } from "../sources/nameList";

// Only the Japanese data needs JMnedict, which isn't in the repository.
const loaded = (await loadNames({ jmnedict: false })).filter(({ id }) => id !== "japanese");

describe("generated data", () => {
  it.each(loaded)("matches a fresh build of $id", ({ id, names, options }) => {
    const files = {
      slavic, norse, anglosaxon, latin, greek, arabic, japanese: undefined,
      celtic, finnish, spanish, french, basque, turkish, luganda, yoruba, hebrew, korean,
    };
    const fresh = holdBack(names);

    expect(buildGroup(id, fresh.used, options)).toEqual(files[id]);
    expect(fresh.heldBack).toEqual(heldBack[id]);
  });

  it("has at least 100 parts per group, all of 2-4 letters", () => {
    for (const id of GROUP_IDS) {
      const uses = ["start", "mid", "end"] as const;
      const parts = dataset.parts.filter((part) => uses.some((use) => part.weights[use][id] > 0));

      expect(parts.length).toBeGreaterThanOrEqual(100);
      expect(parts.every((part) => /^[a-z]{2,4}$/.test(part.text))).toBe(true);

      for (const use of uses) {
        expect(parts.reduce((sum, part) => sum + part.weights[use][id], 0)).toBeCloseTo(1, 3);
      }
    }
  });

  it("has no name in two groups", () => {
    const all = [...loaded.flatMap(({ names }) => [...names.keys()]), ...heldBack.japanese];

    expect(new Set(all).size).toBe(all.length);
    expect(loaded.find(({ id }) => id === "slavic")!.names.has("ahmed")).toBe(false);
  });

  it("keeps Greek names out of the Latin list, and Roman names out of the Greek one", () => {
    const namesOf = (group: string) => loaded.find(({ id }) => id === group)!.names;

    expect(namesOf("latin").has("hippolytus")).toBe(false);
    expect(namesOf("latin").has("claudius")).toBe(true);
    expect(namesOf("greek").has("klaudios")).toBe(false);
  });
});

it.each([
  ["Кузнєцов", "surname", "UA", true],
  ["Воронін", "surname", "UA", true],
  ["Marešová", "surname", "CZ", true],
  ["Іваньків", "surname", "UA", false],
  ["Волошин", "surname", "UA", false],
  ["Антін", "given", "UA", false],
  ["Kowalski", "surname", "PL", false],
  ["Goldberg", "surname", "IL", true],
  ["bérman", "surname", "HE", true],
  ["Simantov", "surname", "IL", false],
  ["Fehrenbach", "surname", "FR", true],
  ["Corvellec", "surname", "FR", true],
  ["Bessières", "surname", "FR", false],
  ["Desprez", "surname", "FR", false],
  ["Franck", "given", "FR", false],
  ["Ratson", "surname", "IL", false],
] as const)("spots foreign surnames: %s", (name, kind, country, expected) => {
  expect(soundsForeign({ name, kind, country })).toBe(expected);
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

it("lets every part of a two-syllable name stand in the middle", () => {
  const names: NameList = new Map([["minho", new Set<Kind>(["given"])]]);
  const { parts } = buildGroup("korean", names, { minCount: 1, balanceKinds: false, twoSyllables: true });

  expect(parts).toEqual([
    { text: "ho", weights: { mid: 0.5, end: 1 } },
    { text: "min", weights: { start: 1, mid: 0.5 } },
  ]);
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
