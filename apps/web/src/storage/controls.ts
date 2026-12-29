import type { GroupId, Length, NameType, Sound } from "@namegen/core";
import { NEW_AMOUNT, type Amounts } from "../logic/sliders";
import { isRecord, readRecord, writeRecord, type Store } from "./store";

export const NAME_TYPES: readonly NameType[] = ["character", "clan", "place", "word"];

/** What the page calls the types. Saved settings and the generator keep the shorter names. */
export const TYPE_LABELS: Record<NameType, string> = {
  character: "First name",
  clan: "Second name",
  place: "Location",
  word: "Generic",
};
export const LENGTHS: readonly Length[] = ["short", "medium", "long"];
export const SOUNDS: readonly Sound[] = ["masculine", "neutral", "feminine"];

/** The stops of the realism slider, one in each of the three ranges that core knows. */
export const REALISM_STAGES = [
  { upTo: 33, realism: 10, label: "strange" },
  { upTo: 66, realism: 50, label: "believable" },
  { upTo: 100, realism: 90, label: "close to real" },
] as const;

const DEFAULT_REALISM = 50;

/** Index of the stage a realism from 0 to 100 belongs to. */
export function realismStage(realism: number): number {
  return REALISM_STAGES.findIndex(({ upTo }) => Math.round(realism) <= upTo);
}

/** Older settings can hold any realism from 0 to 100. It moves to the stop of its range. */
function readRealism(value: unknown): number {
  const valid = typeof value === "number" && value >= 0 && value <= 100;

  return REALISM_STAGES[realismStage(valid ? value : DEFAULT_REALISM)]!.realism;
}

/** A name has at most four parts, so more groups couldn't all be heard. */
export const MAX_GROUPS = 4;

export type Controls = {
  /** The groups in the mix, in the order shown. */
  groups: GroupId[];
  amounts: Amounts;
  type: NameType;
  length: Length;
  sound: Sound;
  realism: number;
};

const KEY = "namegen.settings";
const VERSION = 2;

function oneOf<T>(value: unknown, allowed: readonly T[], fallback: T): T {
  return allowed.find((item) => item === value) ?? fallback;
}

const DEFAULTS: Amounts = { slavic: 0.6, japanese: 0.4 };

/** Version 1 saved percents that added up to 100. As amounts they give the same mix. */
function readAmounts({ amounts, percents }: Record<string, unknown>): Record<string, unknown> {
  if (isRecord(amounts)) {
    return amounts;
  }

  if (!isRecord(percents)) {
    return DEFAULTS;
  }

  return Object.fromEntries(
    Object.entries(percents).map(([id, value]) => [id, Number(value) / 100]),
  );
}

/** The oldest settings don't list their groups. Those above 0 were in the mix. */
function readGroups(
  groups: unknown,
  amounts: Record<string, unknown>,
  available: readonly GroupId[],
): GroupId[] {
  const chosen = Array.isArray(groups)
    ? available
        .filter((id) => groups.includes(id))
        .sort((a, b) => groups.indexOf(a) - groups.indexOf(b))
    : available.filter((id) => Number(amounts[id]) > 0);

  return chosen.slice(0, MAX_GROUPS);
}

function isAmount(value: unknown): value is number {
  return typeof value === "number" && value >= 0 && value <= 1;
}

/** Loads the last used controls. Anything missing or invalid falls back to its default. */
export function loadControls(store: Store | undefined, available: readonly GroupId[]): Controls {
  const saved = readRecord(store, KEY)?.settings;
  const settings = isRecord(saved) ? saved : {};
  let amounts = readAmounts(settings);
  let groups = readGroups(settings.groups, amounts, available);

  if (groups.length === 0) {
    amounts = DEFAULTS;
    groups = readGroups(undefined, amounts, available);
  }

  return {
    groups,
    amounts: Object.fromEntries(
      groups.map((id) => [id, isAmount(amounts[id]) ? amounts[id] : NEW_AMOUNT]),
    ),
    type: oneOf(settings.type, NAME_TYPES, "character"),
    length: oneOf(settings.length, LENGTHS, "medium"),
    sound: oneOf(settings.sound, SOUNDS, "neutral"),
    realism: readRealism(settings.realism),
  };
}

export function saveControls(store: Store | undefined, settings: Controls): boolean {
  return writeRecord(store, KEY, { version: VERSION, settings });
}
