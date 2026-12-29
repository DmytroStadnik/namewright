import type { LockedPart } from "@namegen/core";
import { useState } from "react";
import { FavoriteList } from "./components/FavoriteList";
import { NameList } from "./components/NameList";
import { SettingsForm } from "./components/SettingsForm";
import { TopBar } from "./components/TopBar";
import { loadControls, saveControls, type Controls } from "./storage/controls";
import { AVAILABLE } from "./logic/groups";
import { fitLocks, toggleLock } from "./logic/locks";
import { makeNames } from "./logic/names";
import { browserStore } from "./storage/store";
import { useFavorites } from "./hooks/useFavorites";
import { useMessage } from "./hooks/useMessage";

const store = browserStore();

export function App() {
  const [controls, setControls] = useState(() => loadControls(store, AVAILABLE));
  const [locked, setLocked] = useState<LockedPart[]>([]);
  const [result, setResult] = useState(() => makeNames(controls, []));
  const [view, setView] = useState<"names" | "favorites">("names");
  const [message, showMessage] = useMessage();
  const { favorites, ...saved } = useFavorites(store, () => {
    showMessage("This browser didn't save your favorites");
  });

  function change(changes: Partial<Controls>) {
    const next = { ...controls, ...changes };

    setControls(next);
    saveControls(store, next);
    setLocked(fitLocks(locked, next.length));
  }

  function generate() {
    setResult(makeNames(controls, locked));
    setView("names");
  }

  function toggleFavorite(text: string) {
    if (saved.has(text)) {
      saved.remove(text);
    } else {
      saved.add(text, result.settings);
    }
  }

  async function copy(text: string, done = `Copied ${text}`) {
    try {
      await navigator.clipboard.writeText(text);
      showMessage(done);
    } catch {
      showMessage("Copying isn't allowed here. Select the name instead");
    }
  }

  return (
    <main>
      <TopBar store={store} />

      <SettingsForm controls={controls} onChange={change} onGenerate={generate} />

      <section className="window">
        <h2 className="title">Name list</h2>
        <div className="tabs">
          <button type="button" aria-pressed={view === "names"} onClick={() => setView("names")}>
            Names
          </button>
          <button
            type="button"
            aria-pressed={view === "favorites"}
            onClick={() => setView("favorites")}
          >
            Favorites{favorites.length > 0 && ` (${favorites.length})`}
          </button>
        </div>
        {view === "names" ? (
          <NameList
            names={result.names}
            locked={locked}
            isFavorite={saved.has}
            onLock={(part) => setLocked(toggleLock(locked, part))}
            onCopy={(text) => void copy(text)}
            onStar={toggleFavorite}
          />
        ) : (
          <FavoriteList
            favorites={favorites}
            onCopy={(text) => void copy(text)}
            onCopyAll={() => {
              void copy(favorites.map(({ text }) => text).join("\n"), "Copied all favorites");
            }}
            onRemove={saved.remove}
          />
        )}
      </section>

      <footer>
        <span>© 2026 Dmytro Stadnik</span>
        <a href="https://github.com/DmytroStadnik/namewright">github</a>
      </footer>

      <p className="message" role="status">
        {message}
      </p>
    </main>
  );
}
