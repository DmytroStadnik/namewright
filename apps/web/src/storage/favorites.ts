import type { Settings } from "@namegen/core";
import { isRecord, readRecord, writeRecord, type Store } from "./store";

export type Favorite = {
  id: string;
  text: string;
  /** The settings that gave the name, or null if an older version didn't save them. */
  settings: Settings | null;
  createdAt: string;
};

const KEY = "namegen.favorites";
const VERSION = 1;

/** Fills in what an older or damaged entry lacks. Only the name itself is required. */
function readItem(value: unknown, index: number): Favorite[] {
  if (!isRecord(value) || typeof value.text !== "string" || value.text.trim() === "") {
    return [];
  }

  const { id, text, settings, createdAt } = value;

  return [
    {
      id: typeof id === "string" && id !== "" ? id : `restored-${index}`,
      text,
      settings: isRecord(settings) ? (settings as Settings) : null,
      createdAt: typeof createdAt === "string" ? createdAt : "",
    },
  ];
}

/** Loads the favorites, keeping every usable entry. Never throws. */
export function loadFavorites(store: Store | undefined): Favorite[] {
  const items = readRecord(store, KEY)?.items;

  if (!Array.isArray(items)) {
    return [];
  }

  const seen = new Set<string>();

  return items.flatMap(readItem).filter(({ text }) => !seen.has(text) && seen.add(text));
}

export function saveFavorites(store: Store | undefined, items: Favorite[]): boolean {
  return writeRecord(store, KEY, { version: VERSION, items });
}
