import type { GroupId, Length, NameType, Sound } from "@namegen/core";
import { toPercents, type Percents } from "../logic/sliders";
import { isRecord, readRecord, writeRecord, type Store } from "./store";

export const NAME_TYPES: readonly NameType[] = ["character", "clan", "place", "word"];
export const LENGTHS: readonly Length[] = ["short", "medium", "long"];
export const SOUNDS: readonly Sound[] = ["masculine", "neutral", "feminine"];

/** A name has at most four parts, so more groups couldn't all be heard. */
export const MAX_GROUPS = 4;

export type Controls = {
  /** The groups in the mix, in the order shown. */
  groups: GroupId[];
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

const DEFAULTS: Partial<Percents> = { slavic: 60, japanese: 40 };

/** Settings saved before groups could be added and removed have only percents. */
function readGroups(groups: unknown, percents: Partial<Percents>, available: readonly GroupId[]) {
  const chosen = Array.isArray(groups)
    ? available
        .filter((id) => groups.includes(id))
        .sort((a, b) => groups.indexOf(a) - groups.indexOf(b))
    : available.filter((id) => (percents[id] ?? 0) > 0);

  return chosen.slice(0, MAX_GROUPS);
}

/** Loads the last used controls. Anything missing or invalid falls back to its default. */
export function loadControls(store: Store | undefined, available: readonly GroupId[]): Controls {
  const saved = readRecord(store, KEY)?.settings;
  const settings = isRecord(saved) ? saved : {};
  const { realism } = settings;
  let percents: Partial<Percents> = isRecord(settings.percents) ? settings.percents : DEFAULTS;
  let groups = readGroups(settings.groups, percents, available);

  if (groups.length === 0) {
    percents = DEFAULTS;
    groups = readGroups(undefined, percents, available);
  }

  return {
    groups,
    percents: toPercents(percents, groups),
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
