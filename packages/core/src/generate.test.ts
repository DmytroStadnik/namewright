import { describe, expect, it } from "vitest";
import { buildCandidates } from "./generate";
import type { Affix, Dataset, GroupId, Part, Position, Settings } from "./types";

const none = { slavic: 0, norse: 0, japanese: 0, arabic: 0 };

function part(text: string, group: GroupId, positions: Position[] = ["start", "mid", "end"]): Part {
  const at = (p: Position) => ({ ...none, [group]: positions.includes(p) ? 1 : 0 });
  return { text, weights: { start: at("start"), mid: at("mid"), end: at("end") } };
}

function affix(text: string, group: GroupId, rest: Pick<Affix, "slot" | "types" | "sound">): Affix {
  return { text, ...rest, weights: { ...none, [group]: 1 } };
}

const dataset: Dataset = {
  parts: [
    ...["mir", "bog", "lad", "vol", "zor"].map((t) => part(t, "slavic")),
    ...["ka", "to", "shi", "mu", "ne"].map((t) => part(t, "japanese")),
    ...["kal", "sam", "rud"].map((t) => part(t, "arabic")),
  ],
  affixes: [
    affix("enko", "slavic", { slot: "ending", types: ["clan"] }),
    affix("slav", "slavic", { slot: "ending", types: ["character"], sound: "masculine" }),
    affix("mila", "slavic", { slot: "ending", types: ["character"], sound: "feminine" }),
    affix("Dar ", "arabic", { slot: "prefix", types: ["place"] }),
    affix("al-", "arabic", { slot: "prefix", types: ["clan"] }),
  ],
  groups: {},
};

const base: Settings = {
  mix: { ...none, slavic: 0.6, japanese: 0.4 },
  type: "character",
  length: "medium",
  sound: "neutral",
  realism: 50,
  locked: [],
  seed: 1,
  count: 50,
};

const build = (changes: Partial<Settings> = {}, data = dataset) =>
  buildCandidates(data, { ...base, ...changes });

/** Three parts that always join in the same way. */
const fixed = (texts: string[], changes: Partial<Settings> = {}) =>
  build({ locked: texts.map((text, index) => ({ index, text })), count: 1, ...changes })[0]!.text;

describe("buildCandidates", () => {
  it("repeats the same names for the same seed", () => {
    expect(build()).toEqual(build());
    expect(build({ seed: 2 })).not.toEqual(build());
  });

  it("returns different names", () => {
    const names = build().map((c) => c.text);
    expect(names).toHaveLength(50);
    expect(new Set(names).size).toBe(50);
  });

  it.each([["short", 2], ["medium", 3], ["long", 4]] as const)("%s has %i parts", (length, n) => {
    for (const type of ["character", "clan", "word"] as const) {
      expect(build({ length, type, count: 15 }).every((c) => c.parts.length === n)).toBe(true);
    }
  });

  it("uses only parts of the chosen groups", () => {
    const parts = build({ mix: { ...none, japanese: 1 }, type: "word" }).flatMap((c) => c.parts);
    expect(new Set(parts)).toEqual(new Set(["ka", "to", "shi", "mu", "ne"]));
  });

  it("blends the groups inside names", () => {
    const slavic = new Set(["mir", "bog", "lad", "vol", "zor"]);
    const parts = build({ type: "word", length: "long", count: 300 }).flatMap((c) => c.parts);
    expect(parts.filter((p) => slavic.has(p)).length / parts.length).toBeCloseTo(0.6, 1);
  });

  it("respects positions", () => {
    const data: Dataset = {
      ...dataset,
      parts: [part("ka", "slavic", ["start"]), part("ro", "slavic", ["mid"]), part("vich", "slavic", ["end"])],
    };
    expect(build({ type: "word" }, data).map((c) => c.text)).toEqual(["Karovich"]);
  });

  it("fails clearly when no group has data", () => {
    expect(() => build({ mix: { ...none, norse: 1 } })).toThrow("No name parts");
  });
});

describe("endings and prefixes", () => {
  const endingsOf = (changes: Partial<Settings>) =>
    build({ mix: { ...none, slavic: 1 }, count: 60, ...changes }).map((c) => c.parts.at(-1)!);

  it("match the sound, and are sometimes left out", () => {
    const masculine = endingsOf({ sound: "masculine" });
    expect(masculine).toContain("slav");
    expect(masculine).not.toContain("mila");
    expect(masculine.some((e) => e !== "slav")).toBe(true);
    const neutral = endingsOf({ sound: "neutral" });
    expect(neutral).toEqual(expect.arrayContaining(["slav", "mila"]));
  });

  it("are never used for words", () => {
    expect(endingsOf({ type: "word" }).some((e) => ["slav", "mila", "enko"].includes(e))).toBe(false);
  });

  it("keep a prefix as a separate word", () => {
    const mix = { ...none, arabic: 1 };
    const places = build({ mix, type: "place", length: "short", count: 4 }).map((c) => c.text);
    expect(places.some((t) => /^Dar [A-Z][a-z]+$/.test(t))).toBe(true);
    const clans = build({ mix, type: "clan", length: "short", count: 4 }).map((c) => c.text);
    expect(clans.some((t) => /^al-[A-Z][a-z]+$/.test(t))).toBe(true);
  });
});

describe("joining", () => {
  it("merges a doubled letter", () => {
    expect(fixed(["mir", "ra", "to"])).toBe("Mirato");
  });

  it("replaces the vowel before an ending that starts with one", () => {
    expect(fixed(["bo", "ko", "enko"], { type: "clan" })).toBe("Bokenko");
  });

  it("avoids three vowels in a row and repeated parts", () => {
    const data: Dataset = {
      ...dataset,
      parts: ["kai", "ota", "shi", "mu", "ne", "ro", "da", "ki"].map((t) => part(t, "slavic")),
    };
    const names = build({ type: "word", mix: { ...none, slavic: 1 }, count: 100 }, data);
    const bad = names.filter(
      ({ text, parts }) => /[aeiou]{3}/i.test(text) || parts.some((p, i) => p === parts[i + 1]),
    );
    // Only names that fail all 5 tries keep a bad join.
    expect(bad.length).toBeLessThanOrEqual(1);
  });
});

describe("locked parts", () => {
  it("stay in place while the rest changes", () => {
    const names = build({ locked: [{ index: 1, text: "zor" }] });
    expect(names.every((c) => c.parts[1] === "zor")).toBe(true);
    expect(new Set(names.map((c) => c.parts[0])).size).toBeGreaterThan(1);
  });

  it("can be an ending or a prefix", () => {
    const clans = build({ type: "clan", locked: [{ index: 2, text: "enko" }], count: 10 });
    expect(clans.every((c) => c.parts[2] === "enko")).toBe(true);
    const mix = { ...none, arabic: 1 };
    const places = build({ mix, type: "place", locked: [{ index: 0, text: "Dar " }], count: 5 });
    expect(places.every((c) => /^Dar [A-Z][a-z]+$/.test(c.text))).toBe(true);
  });

  it("are ignored past the end of the name", () => {
    expect(build({ length: "short", locked: [{ index: 3, text: "zor" }], count: 5 })).toHaveLength(5);
  });
});
