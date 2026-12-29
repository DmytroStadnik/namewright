import type { GroupId } from "@namegen/core";
import { describe, expect, it } from "vitest";
import { loadControls, saveControls } from "./controls";
import { loadFavorites, saveFavorites, type Favorite } from "./favorites";
import type { Store } from "./store";

function storeWith(value: string | null): Store & { value: string | null } {
  return {
    value,
    getItem() {
      return this.value;
    },
    setItem(_key, next) {
      this.value = next;
    },
  };
}

const blocked: Store = {
  getItem: () => {
    throw new Error("blocked");
  },
  setItem: () => {
    throw new Error("full");
  },
};

const item: Favorite = { id: "1", text: "Todana", settings: null, createdAt: "2026-12-23T10:00:00.000Z" };

describe("favorites", () => {
  it("come back as they were saved", () => {
    const store = storeWith(null);

    expect(saveFavorites(store, [item])).toBe(true);
    expect(JSON.parse(store.value!)).toEqual({ version: 1, items: [item] });
    expect(loadFavorites(store)).toEqual([item]);
  });

  it.each([
    ["nothing saved", null],
    ["broken JSON", '{"version":1,"items":['],
    ["the wrong shape", '"text"'],
    ["a list without a version", "[1, 2]"],
    ["null", "null"],
    ["items that aren't a list", '{"version":1,"items":{}}'],
  ])("start empty with %s", (_, value) => {
    expect(loadFavorites(storeWith(value))).toEqual([]);
  });

  it("keep the usable entries of damaged data", () => {
    const items = [item, null, 5, { id: "2" }, { id: "3", text: " " }, { ...item, id: "4" }];

    expect(loadFavorites(storeWith(JSON.stringify({ version: 1, items })))).toEqual([item]);
  });

  it("fill in what older entries lack", () => {
    const old = JSON.stringify({ items: [{ text: "Mirako" }] });

    expect(loadFavorites(storeWith(old))).toEqual([
      { id: "restored-0", text: "Mirako", settings: null, createdAt: "" },
    ]);
  });

  it("survive a browser that blocks storage", () => {
    expect(loadFavorites(blocked)).toEqual([]);
    expect(saveFavorites(blocked, [item])).toBe(false);
    expect(loadFavorites(undefined)).toEqual([]);
    expect(saveFavorites(undefined, [item])).toBe(false);
  });
});

describe("controls", () => {
  const defaults = {
    groups: ["slavic", "japanese"], amounts: { slavic: 0.6, japanese: 0.4 },
    type: "character", length: "medium", sound: "neutral", realism: 50,
  };

  it("come back as they were saved", () => {
    const store = storeWith(null);
    const controls = { ...loadControls(store, ["slavic", "japanese"]), type: "clan" as const, realism: 90 };

    saveControls(store, controls);
    expect(loadControls(store, ["slavic", "japanese"])).toEqual(controls);
  });

  const all: GroupId[] = ["slavic", "norse", "latin", "greek", "arabic", "japanese"];
  const saved = (settings: object) => loadControls(storeWith(JSON.stringify({ settings })), all);

  it("find the groups in settings saved before groups could be removed", () => {
    const { groups, amounts } = saved({
      percents: { slavic: 0, norse: 70, japanese: 0, arabic: 30 },
    });

    expect(groups).toEqual(["norse", "arabic"]);
    expect(amounts).toEqual({ norse: 0.7, arabic: 0.3 });
  });

  it("turn the percents of version 1 into amounts", () => {
    expect(saved({ groups: ["latin", "slavic"], percents: { latin: 0, slavic: 100 } })).toMatchObject({
      groups: ["latin", "slavic"],
      amounts: { latin: 0, slavic: 1 },
    });
  });

  it("keep every slider where it was, in the same order", () => {
    const mix = { groups: ["latin", "slavic", "norse"], amounts: { latin: 0, slavic: 1, norse: 1 } };

    expect(saved(mix)).toMatchObject(mix);
  });

  it("put a slider with a missing or invalid amount in the middle", () => {
    const { amounts } = saved({ groups: ["latin", "slavic", "norse"], amounts: { latin: 7, slavic: "x" } });

    expect(amounts).toEqual({ latin: 0.5, slavic: 0.5, norse: 0.5 });
  });

  it.each([[0, 10], [33, 10], [34, 50], [66, 50], [67, 90], [100, 90], [-1, 50], ["high", 50]])(
    "move a realism of %s to the stop at %s",
    (realism, expected) => expect(saved({ realism }).realism).toBe(expected),
  );

  it("drop unknown groups and any past the limit", () => {
    expect(saved({ groups: ["elvish"], amounts: {} })).toMatchObject({ groups: ["slavic", "japanese"] });
    expect(saved({ groups: [...all, "slavic"], amounts: {} }).groups).toHaveLength(4);
  });

  it("fall back to the defaults for missing or invalid values", () => {
    const load = (value: string | null) => loadControls(storeWith(value), ["slavic", "japanese"]);

    expect(load(null)).toEqual(defaults);
    expect(load("{oops")).toEqual(defaults);

    expect(load(JSON.stringify({ settings: { type: "dragon", realism: 900, length: "long" } }))).toEqual({
      ...defaults,
      length: "long",
    });

    expect(loadControls(blocked, ["slavic", "japanese"])).toEqual(defaults);
  });
});
