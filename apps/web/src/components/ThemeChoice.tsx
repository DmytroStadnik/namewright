import { useLayoutEffect, useState } from "react";
import type { Store } from "../storage/store";
import { loadTheme, saveTheme, THEMES } from "../storage/theme";
import { Choice } from "./Choice";
import { THEME_ICONS } from "./themeIcons";

const THEME_LABELS = { auto: "Same as system", light: "Light", dark: "Dark" };

export function ThemeChoice({ store }: { store: Store | undefined }) {
  const [theme, setTheme] = useState(() => loadTheme(store));

  useLayoutEffect(() => {
    if (theme === "auto") {
      delete document.documentElement.dataset.theme;
    } else {
      document.documentElement.dataset.theme = theme;
    }
  }, [theme]);

  return (
    <Choice
      label="Theme"
      options={THEMES}
      labels={THEME_LABELS}
      icons={THEME_ICONS}
      value={theme}
      onChange={(next) => {
        setTheme(next);
        saveTheme(store, next);
      }}
    />
  );
}
