import {
  GENERATE_CONFIG,
  generateNames,
  GROUP_IDS,
  type GeneratedName,
  type GroupId,
  type LockedPart,
  type Settings,
} from "@namegen/core";
import { dataset } from "@namegen/data";
import { useEffect, useLayoutEffect, useState, type CSSProperties } from "react";
import { LENGTHS, loadControls, MAX_GROUPS, NAME_TYPES, saveControls, SOUNDS, type Controls } from "./controls";
import { loadFavorites, saveFavorites, type Favorite } from "./favorites";
import { addGroup, moveSlider, toMix, toPercents } from "./sliders";
import { browserStore } from "./storage";
import { loadTheme, saveTheme, THEMES } from "./theme";

const COUNT = 10;
const LABELS: Record<GroupId, string> = {
  slavic: "Slavic",
  norse: "Norse",
  anglosaxon: "Anglo-Saxon",
  latin: "Latin",
  greek: "Greek",
  japanese: "Japanese",
  arabic: "Arabic",
  celtic: "Celtic",
  finnish: "Finnish",
  spanish: "Spanish",
  basque: "Basque",
  turkish: "Turkish",
  luganda: "Luganda",
  yoruba: "Yoruba",
};

const store = browserStore();
const available = GROUP_IDS.filter((id) => dataset.groups[id]);

type Result = { settings: Settings; names: GeneratedName[] };

function randomNumber(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!;
}

function generate({ percents, groups: _, ...controls }: Controls, locked: LockedPart[]): Result {
  const settings: Settings = {
    ...controls,
    mix: toMix(percents),
    locked,
    seed: randomNumber(),
    count: COUNT,
  };
  return { settings, names: generateNames(dataset, settings) };
}

function realismLabel(realism: number): string {
  if (realism <= 33) return "strange";
  return realism <= 66 ? "believable" : "close to real";
}

function Choice<T extends string>(props: {
  label: string;
  options: readonly T[];
  value: T;
  onChange: (value: T) => void;
  disabled?: boolean;
}) {
  const { label, options, value, onChange, disabled } = props;
  return (
    <fieldset className="choice" disabled={disabled}>
      <legend>{label}</legend>
      <div className="options">
        {options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={label}
              checked={option === value}
              onChange={() => onChange(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Slider(props: {
  label: string;
  value: number;
  text: string;
  onChange: (value: number) => void;
}) {
  const { label, value, text, onChange } = props;
  return (
    <label className="slider">
      <span>{label}</span>
      <output>{text}</output>
      <input
        type="range"
        min={0}
        max={100}
        value={value}
        style={{ "--value": `${value}%` } as CSSProperties}
        aria-valuetext={text}
        onChange={(event) => onChange(event.target.valueAsNumber)}
      />
    </label>
  );
}

function NameRow(props: {
  name: GeneratedName;
  locked: LockedPart[];
  starred: boolean;
  onLock: (part: LockedPart) => void;
  onCopy: () => void;
  onStar: () => void;
}) {
  const { name, locked, starred, onLock, onCopy, onStar } = props;
  return (
    <li className="row">
      <span className="name" role="group" aria-label={name.text}>
        {name.segments.map(({ text, part }) => {
          const original = name.parts[part]!;
          const isLocked = locked.some((lock) => lock.index === part && lock.text === original);
          return (
            <button
              key={part}
              type="button"
              className="part"
              aria-pressed={isLocked}
              aria-label={`Lock ${original.trim()}`}
              onClick={() => onLock({ index: part, text: original })}
            >
              {text}
            </button>
          );
        })}
      </span>
      <button type="button" className="quiet" aria-label={`Copy ${name.text}`} onClick={onCopy}>
        Copy
      </button>
      <button
        type="button"
        className="star"
        aria-pressed={starred}
        aria-label={`Favorite ${name.text}`}
        onClick={onStar}
      >
        {starred ? "★" : "☆"}
      </button>
    </li>
  );
}

export function App() {
  const [controls, setControls] = useState(() => loadControls(store, available));
  const [locked, setLocked] = useState<LockedPart[]>([]);
  const [result, setResult] = useState(() => generate(controls, []));
  const [favorites, setFavorites] = useState(() => loadFavorites(store));
  const [message, setMessage] = useState("");
  const [view, setView] = useState<"names" | "favorites">("names");
  const [theme, setTheme] = useState(() => loadTheme(store));

  useLayoutEffect(() => {
    if (theme === "auto") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
  }, [theme]);

  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(() => setMessage(""), 2500);
    return () => clearTimeout(timer);
  }, [message]);

  function change(changes: Partial<Controls>) {
    const next = { ...controls, ...changes };
    setControls(next);
    saveControls(store, next);
    // A shorter name has no room for the last locks.
    setLocked(locked.filter((lock) => lock.index < GENERATE_CONFIG.partCount[next.length]));
  }

  function toggleLock(part: LockedPart) {
    const same = locked.some((lock) => lock.index === part.index && lock.text === part.text);
    const others = locked.filter((lock) => lock.index !== part.index);
    setLocked(same ? others : [...others, part].sort((a, b) => a.index - b.index));
  }

  function updateFavorites(next: Favorite[]) {
    setFavorites(next);
    if (!saveFavorites(store, next)) setMessage("This browser didn't save your favorites");
  }

  function toggleFavorite(text: string) {
    if (favorites.some((item) => item.text === text)) {
      updateFavorites(favorites.filter((item) => item.text !== text));
      return;
    }
    const createdAt = new Date().toISOString();
    const id = `${createdAt}-${randomNumber()}`;
    updateFavorites([{ id, text, settings: result.settings, createdAt }, ...favorites]);
  }

  async function copy(text: string, done: string) {
    try {
      await navigator.clipboard.writeText(text);
      setMessage(done);
    } catch {
      setMessage("Copying isn't allowed here. Select the name instead");
    }
  }

  const { groups, percents, type, length, sound, realism } = controls;
  return (
    <main>
      <header>
        <h1>Namewright</h1>
        <a href="/about.html">About and credits</a>
        <Choice
          label="Theme"
          options={THEMES}
          value={theme}
          onChange={(next) => {
            setTheme(next);
            saveTheme(store, next);
          }}
        />
      </header>

      <form
        className="window controls"
        onSubmit={(event) => {
          event.preventDefault();
          setResult(generate(controls, locked));
          setView("names");
        }}
      >
        <h2 className="title">Settings</h2>
        <div className="fields">
          <fieldset className="mix">
            <legend>Mix</legend>
            {groups.map((id) => (
              <div key={id} className="group">
                <Slider
                  label={LABELS[id]}
                  value={percents[id]}
                  text={`${percents[id]}%`}
                  onChange={(value) => {
                    change({ percents: moveSlider(percents, groups, id, value) });
                  }}
                />
                {groups.length > 1 && (
                  <button
                    type="button"
                    className="remove"
                    aria-label={`Remove ${LABELS[id]}`}
                    onClick={() => {
                      const rest = groups.filter((group) => group !== id);
                      change({ groups: rest, percents: toPercents(percents, rest) });
                    }}
                  >
                    ×
                  </button>
                )}
              </div>
            ))}
            {groups.length < MAX_GROUPS && (
              <select
                className="add"
                aria-label="Add a group"
                value=""
                onChange={(event) => {
                  const id = event.target.value as GroupId;
                  change({ groups: [...groups, id], percents: addGroup(percents, groups, id) });
                }}
              >
                <option value="" disabled>
                  Add a group
                </option>
                {available
                  .filter((id) => !groups.includes(id))
                  .map((id) => (
                    <option key={id} value={id}>
                      {LABELS[id]}
                    </option>
                  ))}
              </select>
            )}
          </fieldset>
          <Choice label="Type" options={NAME_TYPES} value={type} onChange={(v) => change({ type: v })} />
          <Choice label="Length" options={LENGTHS} value={length} onChange={(v) => change({ length: v })} />
          <Choice
            label="Sound"
            options={SOUNDS}
            value={sound}
            onChange={(v) => change({ sound: v })}
            disabled={type !== "character"}
          />
          <Slider
            label="Realism"
            value={realism}
            text={realismLabel(realism)}
            onChange={(value) => change({ realism: value })}
          />
          <button type="submit" className="primary">
            Generate names
          </button>
        </div>
      </form>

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
          <>
            <div className="bar">
              {locked.length === 0 ? (
                <span>Tap part of a name to keep it in the next list.</span>
              ) : (
                <>
                  <span>Keeping</span>
                  {locked.map((lock) => (
                    <button
                      key={lock.index}
                      type="button"
                      className="chip"
                      aria-label={`Unlock ${lock.text.trim()}`}
                      onClick={() => toggleLock(lock)}
                    >
                      {lock.text} <span aria-hidden="true">×</span>
                    </button>
                  ))}
                </>
              )}
            </div>
            {result.names.length === 0 ? (
              <p className="empty">
                No names fit these settings. Unlock a part, or move the mix closer to it.
              </p>
            ) : (
              <ul>
                {result.names.map((name) => (
                  <NameRow
                    key={name.text}
                    name={name}
                    locked={locked}
                    starred={favorites.some((item) => item.text === name.text)}
                    onLock={toggleLock}
                    onCopy={() => void copy(name.text, `Copied ${name.text}`)}
                    onStar={() => toggleFavorite(name.text)}
                  />
                ))}
              </ul>
            )}
          </>
        ) : (
          <>
            <div className="bar">
              {favorites.length === 0 ? (
                <span>Star a name to save it in this browser.</span>
              ) : (
                <>
                  <span>Clearing browser data deletes these.</span>
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => {
                      void copy(favorites.map((f) => f.text).join("\n"), "Copied all favorites");
                    }}
                  >
                    Copy all
                  </button>
                </>
              )}
            </div>
            <ul>
              {favorites.map(({ id, text }) => (
                <li key={id} className="row">
                  <span className="name">{text}</span>
                  <button
                    type="button"
                    className="quiet"
                    aria-label={`Copy ${text}`}
                    onClick={() => void copy(text, `Copied ${text}`)}
                  >
                    Copy
                  </button>
                  <button
                    type="button"
                    className="quiet"
                    aria-label={`Remove ${text}`}
                    onClick={() => toggleFavorite(text)}
                  >
                    Remove
                  </button>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>

      <p className="message" role="status">
        {message}
      </p>
    </main>
  );
}
