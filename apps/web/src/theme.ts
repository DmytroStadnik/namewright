import { readRecord, writeRecord, type Store } from "./storage";

export const THEMES = ["auto", "light", "dark"] as const;
export type Theme = (typeof THEMES)[number];

/** `public/theme.js` reads the same key before the page is drawn. */
const KEY = "namegen.theme";
const VERSION = 1;

/** Anything missing or invalid follows the system. */
export function loadTheme(store: Store | undefined): Theme {
  const saved = readRecord(store, KEY)?.theme;
  return THEMES.find((theme) => theme === saved) ?? "auto";
}

export function saveTheme(store: Store | undefined, theme: Theme): boolean {
  return writeRecord(store, KEY, { version: VERSION, theme });
}
