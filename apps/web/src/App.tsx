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
import { useEffect, useRef, useState } from "react";
import { LENGTHS, loadControls, NAME_TYPES, saveControls, SOUNDS, type Controls } from "./controls";
import { loadFavorites, saveFavorites, type Favorite } from "./favorites";
import { moveSlider, toMix } from "./sliders";
import { browserStore } from "./storage";

const COUNT = 10;
const LABELS: Record<GroupId, string> = {
  slavic: "Slavic",
  norse: "Norse",
  japanese: "Japanese",
  arabic: "Arabic",
};

const store = browserStore();
const available = GROUP_IDS.filter((id) => dataset.groups[id]);

type Result = { settings: Settings; names: GeneratedName[] };

function randomNumber(): number {
  return crypto.getRandomValues(new Uint32Array(1))[0]!;
}

function generate({ percents, ...controls }: Controls, locked: LockedPart[]): Result {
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
  const namesRef = useRef<HTMLElement>(null);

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

  function showNewNames() {
    setResult(generate(controls, locked));
    // On a phone the list starts below the controls, out of sight.
    const section = namesRef.current;
    if (section && section.getBoundingClientRect().top > window.innerHeight / 2) {
      const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      section.scrollIntoView({ behavior: calm ? "auto" : "smooth" });
    }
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

  const { percents, type, length, sound, realism } = controls;
  return (
    <main>
      <h1>Fantasy name generator</h1>

      <form
        className="controls"
        onSubmit={(event) => {
          event.preventDefault();
          showNewNames();
        }}
      >
        <fieldset>
          <legend>Mix</legend>
          {available.map((id) => (
            <Slider
              key={id}
              label={LABELS[id]}
              value={percents[id]}
              text={`${percents[id]}%`}
              onChange={(value) => change({ percents: moveSlider(percents, available, id, value) })}
            />
          ))}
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
        <div className="generate">
          <button type="submit" className="primary">
            Generate names
          </button>
        </div>
      </form>

      <section aria-labelledby="names" ref={namesRef}>
        <h2 id="names">Names</h2>
        <div className="locks">
          {locked.length === 0 ? (
            <p>Tap part of a name to keep it in the next list.</p>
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
                onCopy={() => copy(name.text, `Copied ${name.text}`)}
                onStar={() => toggleFavorite(name.text)}
              />
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="favorites">
        <header>
          <h2 id="favorites">Favorites</h2>
          {favorites.length > 0 && (
            <button
              type="button"
              className="quiet"
              onClick={() => copy(favorites.map((f) => f.text).join("\n"), "Copied all favorites")}
            >
              Copy all
            </button>
          )}
        </header>
        {favorites.length === 0 ? (
          <p className="empty">Star a name to save it in this browser.</p>
        ) : (
          <>
            <ul>
              {favorites.map(({ id, text }) => (
                <li key={id} className="row">
                  <span className="name">{text}</span>
                  <button
                    type="button"
                    className="quiet"
                    aria-label={`Copy ${text}`}
                    onClick={() => copy(text, `Copied ${text}`)}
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
            <p className="empty">Clearing your browser data deletes these. Copy them to keep them.</p>
          </>
        )}
      </section>

      <p className="message" role="status">
        {message}
      </p>
    </main>
  );
}
