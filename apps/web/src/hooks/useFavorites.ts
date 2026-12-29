import type { Settings } from "@namegen/core";
import { useState } from "react";
import { loadFavorites, saveFavorites, type Favorite } from "../storage/favorites";
import { randomNumber } from "../logic/random";
import type { Store } from "../storage/store";

/** The saved names, newest first. `onSaveFailed` runs when the browser refuses to save. */
export function useFavorites(store: Store | undefined, onSaveFailed: () => void) {
  const [favorites, setFavorites] = useState(() => loadFavorites(store));

  function update(next: Favorite[]) {
    setFavorites(next);

    if (!saveFavorites(store, next)) {
      onSaveFailed();
    }
  }

  function add(text: string, settings: Settings) {
    const createdAt = new Date().toISOString();
    const id = `${createdAt}-${randomNumber()}`;

    update([{ id, text, settings, createdAt }, ...favorites]);
  }

  function remove(text: string) {
    update(favorites.filter((item) => item.text !== text));
  }

  const has = (text: string) => favorites.some((item) => item.text === text);

  return { favorites, add, remove, has };
}
