import { perGroup, type GroupId } from "@namegen/core";
import { describe, expect, it } from "vitest";
import { toMix } from "./sliders";

const four: GroupId[] = ["slavic", "norse", "japanese", "arabic"];
const same = (amount: number) => perGroup(Object.fromEntries(four.map((id) => [id, amount])));
const quarters = perGroup(same(0.25));

describe("toMix", () => {
  it.each([1, 0.3, 0.01, 0])("shares equally when every slider is at %s", (amount) => {
    const mix = toMix(same(amount), four);

    for (const id of four) {
      expect(mix[id]).toBeCloseTo(quarters[id]);
    }
  });

  it("gives each group its part of the total", () => {
    expect(toMix({ slavic: 1, japanese: 0.25 }, ["slavic", "japanese"]))
      .toEqual(perGroup({ slavic: 0.8, japanese: 0.2 }));
  });

  it("leaves out a group at 0 when another is above it", () => {
    expect(toMix({ slavic: 0.2, japanese: 0 }, ["slavic", "japanese"])).toEqual(perGroup({ slavic: 1 }));
  });

  it("gives a single group everything, wherever its slider is", () => {
    for (const amount of [0, 0.07, 0.5, 1]) {
      expect(toMix({ latin: amount }, ["latin"])).toEqual(perGroup({ latin: 1 }));
    }
  });

  it("ignores groups that aren't in the mix", () => {
    expect(toMix({ slavic: 0.5, norse: 1 }, ["slavic"])).toEqual(perGroup({ slavic: 1 }));
  });

  it("adds up to 1", () => {
    for (let i = 1; i <= 100; i++) {
      const amounts = { slavic: i / 100, norse: 0.37, japanese: 0.91, arabic: (i % 7) / 10 };
      const sum = Object.values(toMix(amounts, four)).reduce((a, b) => a + b, 0);

      expect(sum).toBeCloseTo(1, 10);
    }
  });
});
