import type { GroupId, Length, NameType, Sound } from "@namegen/core";
import { toPercents, type Percents } from "./sliders";
import { isRecord, readRecord, writeRecord, type Store } from "./storage";

export const NAME_TYPES: readonly NameType[] = ["character", "clan", "place", "word"];
export const LENGTHS: readonly Length[] = ["short", "medium", "long"];
export const SOUNDS: readonly Sound[] = ["masculine", "neutral", "feminine"];

export type Controls = {
  percents: Percents;
  type: NameType;
  length: Length;
  sound: Sound;
  realism: number;
};

const KEY = "namegen.settings";
const VERSION = 1;

function oneOf<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

/** Loads the last used controls. Anything missing or invalid falls back to its default. */
export function loadControls(store: Store | undefined, available: readonly GroupId[]): Controls {
  const saved = readRecord(store, KEY)?.settings;
  const settings = isRecord(saved) ? saved : {};
  const { realism, percents } = settings;
  return {
    percents: toPercents(isRecord(percents) ? percents : { slavic: 60, japanese: 40 }, available),
    type: oneOf(settings.type, NAME_TYPES, "character"),
    length: oneOf(settings.length, LENGTHS, "medium"),
    sound: oneOf(settings.sound, SOUNDS, "neutral"),
    realism:
      typeof realism === "number" && realism >= 0 && realism <= 100 ? Math.round(realism) : 50,
  };
}

export function saveControls(store: Store | undefined, settings: Controls): boolean {
  return writeRecord(store, KEY, { version: VERSION, settings });
}
