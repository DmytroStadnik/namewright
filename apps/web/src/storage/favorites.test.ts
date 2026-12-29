import { perGroup, type GroupId } from "@namegen/core";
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
    groups: ["slavic", "japanese"], percents: perGroup({ slavic: 60, japanese: 40 }),
    type: "character", length: "medium", sound: "neutral", realism: 50,
  };

  it("come back as they were saved", () => {
    const store = storeWith(null);
    const controls = { ...loadControls(store, ["slavic", "japanese"]), type: "clan" as const, realism: 80 };

    saveControls(store, controls);
    expect(loadControls(store, ["slavic", "japanese"])).toEqual(controls);
  });

  const all: GroupId[] = ["slavic", "norse", "latin", "greek", "arabic", "japanese"];
  const saved = (settings: object) => loadControls(storeWith(JSON.stringify({ settings })), all);

  it("find the groups in settings saved before groups could be removed", () => {
    const { groups, percents } = saved({
      percents: { slavic: 0, norse: 70, japanese: 0, arabic: 30 },
    });

    expect(groups).toEqual(["norse", "arabic"]);
    expect(percents).toEqual(perGroup({ norse: 70, arabic: 30 }));
  });

  it("keep a chosen group at 0% and the order of the groups", () => {
    const { groups, percents } = saved({ groups: ["latin", "slavic"], percents: { latin: 0, slavic: 100 } });

    expect(groups).toEqual(["latin", "slavic"]);
    expect(percents).toEqual(perGroup({ slavic: 100 }));
  });

  it("drop unknown groups and any past the limit", () => {
    expect(saved({ groups: ["elvish"], percents: {} })).toMatchObject({ groups: ["slavic", "japanese"] });
    expect(saved({ groups: [...all, "slavic"], percents: {} }).groups).toHaveLength(4);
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
