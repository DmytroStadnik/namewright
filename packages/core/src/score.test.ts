import { describe, expect, it } from "vitest";
import { createScorer, driftBetween, lettersInTriples, strongestGroup } from "./score";
import { perGroup, type Group, type GroupId, type Mix } from "./types";

const none: Mix = perGroup();

function group(id: GroupId, names: string[]): Group {
  const triples: Record<string, number> = {};

  for (const t of names.flatMap(lettersInTriples)) {
    triples[t] = (triples[t] ?? 0) + 1;
  }

  return { id, triples, rules: [], maxCluster: 3, allowedFinals: "any" };
}

const groups = {
  slavic: group("slavic", ["vladimir", "bogdan", "ivanov"]),
  japanese: group("japanese", ["takeshi", "kenzou", "haruko"]),
};
const settings = { smoothing: 0.1, neighbour: 0.25, sharpness: 1 };
const scorer = createScorer(groups, settings);

it("splits names into triples, word by word", () => {
  expect(lettersInTriples("Ana")).toEqual(["^an", "ana", "na$"]);
  expect(lettersInTriples("Dar Mu")).toEqual(["^da", "dar", "ar$", "^mu", "mu$"]);
});

describe("createScorer", () => {
  it("gives a name's own group the largest share", () => {
    expect(scorer.measure("Bogdan").slavic).toBeGreaterThan(0.8);
    expect(scorer.measure("Takeshi").japanese).toBeGreaterThan(0.8);
  });

  it("sees both groups in a blend", () => {
    const mix = scorer.measure("bogdantakeshi");

    expect(mix.slavic).toBeGreaterThan(0.25);
    expect(mix.japanese).toBeGreaterThan(0.25);
  });

  it("returns shares that add up to 1, with 0 for groups without data", () => {
    const mix = scorer.measure("vlakeshi");

    expect(mix.slavic + mix.japanese).toBeCloseTo(1);
    expect(mix.norse + mix.arabic).toBe(0);
  });

  it("follows the formula in the spec when neighbours don't count", () => {
    const tiny = {
      slavic: { ...group("slavic", []), triples: { "^a$": 3, "^b$": 1 } },
      japanese: { ...group("japanese", []), triples: { "^a$": 1 } },
    };
    const plain = createScorer(tiny, { smoothing: 0.5, neighbour: 0, sharpness: 2 });
    const slavic = (3.5 / 5) ** 2;
    const japanese = (1.5 / 2) ** 2;

    expect(plain.measure("a").slavic).toBeCloseTo(slavic / (slavic + japanese));
  });

  it("lets neighbours settle unclear triples", () => {
    const alone = createScorer(groups, { ...settings, neighbour: 0 });

    // "xx" is unknown to both groups; "bogd" isn't.
    expect(scorer.measure("bogdxx").slavic).toBeGreaterThan(alone.measure("bogdxx").slavic);
  });

  it("needs at least one group", () => {
    expect(() => createScorer({})).toThrow("No groups");
  });
});

it("finds the strongest group and the drift", () => {
  const measured = { ...none, slavic: 0.45, japanese: 0.55 };

  expect(strongestGroup(measured)).toBe("japanese");
  expect(driftBetween(measured, { ...none, slavic: 0.6, japanese: 0.4 })).toBeCloseTo(15);
});

it("rates names made of common triples as more familiar", () => {
  const mix = { ...none, slavic: 1 };

  expect(scorer.familiarity("bogdan", mix)).toBeGreaterThan(scorer.familiarity("bogxan", mix));
  // Triples of a group that isn't chosen don't count.
  expect(scorer.familiarity("takeshi", mix)).toBeCloseTo(-6);
});
