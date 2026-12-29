import { describe, expect, it } from "vitest";
import type { Store } from "./store";
import { loadTheme, saveTheme, THEMES } from "./theme";

function storeWith(value: string | null): Store {
  return {
    getItem: () => value,
    setItem: (_key, next) => {
      value = next;
    },
  };
}

describe("theme", () => {
  it.each(THEMES)("%s comes back as it was saved", (theme) => {
    const store = storeWith(null);

    expect(saveTheme(store, theme)).toBe(true);
    expect(loadTheme(store)).toBe(theme);
  });

  it.each([
    ["nothing saved", null],
    ["broken JSON", '{"version":1,'],
    ["an unknown theme", '{"version":1,"theme":"pink"}'],
    ["another shape", '["dark"]'],
  ])("follows the system with %s", (_, value) => {
    expect(loadTheme(storeWith(value))).toBe("auto");
  });

  it("survives a blocked store", () => {
    const fail = () => {
      throw new Error("blocked");
    };
    const blocked: Store = { getItem: fail, setItem: fail };

    expect(loadTheme(blocked)).toBe("auto");
    expect(saveTheme(blocked, "dark")).toBe(false);
    expect(loadTheme(undefined)).toBe("auto");
  });
});
