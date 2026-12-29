import { perGroup, type GroupId } from "@namegen/core";
import { describe, expect, it } from "vitest";
import { addGroup, moveSlider, toMix, toPercents } from "./sliders";

const all: GroupId[] = ["slavic", "norse", "japanese", "arabic"];
const two: GroupId[] = ["slavic", "japanese"];
const sum = (percents: Record<GroupId, number>) => all.reduce((n, id) => n + percents[id], 0);

describe("moveSlider", () => {
  it("rescales the others in proportion", () => {
    const start = perGroup({ slavic: 40, norse: 30, japanese: 20, arabic: 10 });

    expect(moveSlider(start, all, "slavic", 70)).toEqual(perGroup({ slavic: 70, norse: 15, japanese: 10, arabic: 5 }));
  });

  it("always adds up to 100 in whole numbers", () => {
    let percents = toPercents({ slavic: 1, norse: 1, japanese: 1, arabic: 1 }, all);

    for (let i = 0; i < 2000; i++) {
      percents = moveSlider(percents, all, all[i % 4]!, (i * 37) % 101);
      expect(sum(percents)).toBe(100);
      expect(all.every((id) => Number.isInteger(percents[id]) && percents[id] >= 0)).toBe(true);
    }
  });

  it("shares the rest equally when the others are at 0", () => {
    const start = perGroup({ slavic: 100, norse: 0, japanese: 0, arabic: 0 });

    expect(moveSlider(start, all, "slavic", 40)).toEqual(perGroup({ slavic: 40, norse: 20, japanese: 20, arabic: 20 }));
  });

  it("leaves groups without data at 0 and limits the value", () => {
    const start = toPercents({ slavic: 60, japanese: 40 }, two);

    expect(moveSlider(start, two, "slavic", 25)).toEqual(perGroup({ slavic: 25, norse: 0, japanese: 75, arabic: 0 }));
    expect(moveSlider(start, two, "slavic", 140).slavic).toBe(100);
    expect(moveSlider(start, ["slavic"], "slavic", 10).slavic).toBe(100);
  });
});

it("toPercents repairs weights that don't add up", () => {
  expect(toPercents({ slavic: 30, norse: 50, japanese: 30 }, two))
    .toMatchObject({ slavic: 50, norse: 0, japanese: 50 });

  expect(toPercents({ slavic: Number.NaN, japanese: -5 }, two))
    .toMatchObject({ slavic: 50, japanese: 50 });
});

it("toMix gives shares from 0 to 1", () => {
  expect(toMix(perGroup({ slavic: 60, norse: 0, japanese: 40, arabic: 0 })))
    .toEqual(perGroup({ slavic: 0.6, norse: 0, japanese: 0.4, arabic: 0 }));
});

it("addGroup gives the new group an equal share and keeps the proportions of the others", () => {
  const start = toPercents({ slavic: 60, japanese: 40 }, two);

  expect(addGroup(start, two, "latin")).toEqual(perGroup({ slavic: 40, japanese: 27, latin: 33 }));
});
