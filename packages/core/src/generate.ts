import { GENERATE_CONFIG } from "./config";
import { affixChance, transformChance } from "./realism";
import { pickWeighted, type Rng } from "./rng";
import { transformPart } from "./transform";
import {
  GROUP_IDS,
  type Affix,
  type Candidate,
  type Dataset,
  type GroupId,
  type Mix,
  type Position,
  type Settings,
} from "./types";

/** A joined name that still knows where its letters came from, for repair. */
export type BuiltName = Candidate & {
  prefix: string;
  /** Everything after the prefix, in lowercase. */
  body: string;
  /** For each letter of the body, the index of its part. */
  owners: number[];
};

type Slot = { text: string; role: "prefix" | "part" | "ending" };

const VOWEL = /[aeiou]/;
const VOWEL_RUN = new RegExp(`[aeiou]{${GENERATE_CONFIG.maxVowelRun + 1}}`);

function mixWeight(weights: Record<GroupId, number>, mix: Mix): number {
  return GROUP_IDS.reduce((sum, id) => sum + mix[id] * weights[id], 0);
}

export function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Joins everything after the prefix. A letter shared at a seam belongs to the earlier part. */
function joinBody(slots: (Slot | undefined)[]): { body: string; owners: number[] } {
  let body = "";
  let owners: number[] = [];

  slots.forEach((slot, index) => {
    if (!slot || slot.role === "prefix") {
      return;
    }

    const { text, role } = slot;

    if (role === "ending" && body.length > 1 && VOWEL.test(text.charAt(0)) && VOWEL.test(body.slice(-1))) {
      body = body.slice(0, -1);
      owners = owners.slice(0, -1);
    }

    const added = body.slice(-1) === text.charAt(0) ? text.slice(1) : text;

    body += added;
    owners = [...owners, ...Array.from(added, () => index)];
  });

  return { body, owners };
}

/** The parts a mix can use in each position, with their weights. */
export type PartPools = Record<Position, { text: string; weight: number }[]>;

/** Works the weights out once, so a whole batch of names can share them. */
export function preparePools(dataset: Dataset, mix: Mix): PartPools {
  const pool = (position: Position) =>
    dataset.parts
      .map((part) => ({ text: part.text, weight: mixWeight(part.weights[position], mix) }))
      .filter((part) => part.weight > 0);

  return { start: pool("start"), mid: pool("mid"), end: pool("end") };
}

function affixesFor(dataset: Dataset, { type, sound }: Settings): Affix[] {
  return dataset.affixes.filter(
    (affix) =>
      affix.types.includes(type) &&
      (type !== "character" || sound === "neutral" || !affix.sound || affix.sound === sound),
  );
}

/** Puts the locked parts back, then adds an ending or prefix if one is due and its slot is free. */
function fixedSlots(dataset: Dataset, settings: Settings, rng: Rng): (Slot | undefined)[] {
  const count = GENERATE_CONFIG.partCount[settings.length];
  const slots: (Slot | undefined)[] = Array.from({ length: count });
  const roleOf = (text: string, index: number): Slot["role"] => {
    const isAffix = (slot: Affix["slot"]) =>
      dataset.affixes.some(
        (a) => a.slot === slot && a.text === text && a.types.includes(settings.type),
      );

    if (index === 0 && isAffix("prefix")) {
      return "prefix";
    }

    if (index === count - 1 && isAffix("ending")) {
      return "ending";
    }

    return "part";
  };

  for (const { index, text } of settings.locked) {
    if (index >= 0 && index < count) {
      slots[index] = { text, role: roleOf(text, index) };
    }
  }

  // Always drawn, so locking a part doesn't shift the rest of the sequence.
  const wanted = rng() < affixChance(settings);

  if (!wanted || slots.some((slot) => slot && slot.role !== "part")) {
    return slots;
  }

  const slotIndex = (affix: Affix) => (affix.slot === "prefix" ? 0 : count - 1);
  const free = affixesFor(dataset, settings).filter((affix) => !slots[slotIndex(affix)]);
  const affix = pickWeighted(free, (a) => mixWeight(a.weights, settings.mix), rng);

  if (affix) {
    slots[slotIndex(affix)] = { text: affix.text, role: affix.slot };
  }

  return slots;
}

function fits(slots: (Slot | undefined)[], index: number): boolean {
  const text = slots[index]!.text;

  if (slots[index - 1]?.text === text || slots[index + 1]?.text === text) {
    return false;
  }

  return !VOWEL_RUN.test(joinBody(slots.slice(0, index + 2)).body);
}

/** Builds one name from weighted parts, some of them transformed. Repair and scoring come later. */
export function buildCandidate(
  dataset: Dataset,
  settings: Settings,
  rng: Rng,
  pools = preparePools(dataset, settings.mix),
): BuiltName {
  const slots = fixedSlots(dataset, settings, rng);
  const first = slots[0]?.role === "prefix" ? 1 : 0;

  for (let i = first; i < slots.length; i++) {
    if (slots[i]) {
      continue;
    }

    const position: Position = i === first ? "start" : i === slots.length - 1 ? "end" : "mid";

    for (let tries = 0; tries < GENERATE_CONFIG.joinTries; tries++) {
      const part = pickWeighted(pools[position], (p) => p.weight, rng);

      if (!part) {
        throw new Error("No name parts for this mix");
      }

      const changed = rng() < transformChance(settings);

      slots[i] = { text: changed ? transformPart(part.text, rng) : part.text, role: "part" };

      if (fits(slots, i)) {
        break;
      }
    }
  }

  const all = slots as Slot[];
  const prefix = all[0]!.role === "prefix" ? all[0]!.text : "";
  const { body, owners } = joinBody(all);
  const parts = all.map((slot) => slot.text);

  return { text: prefix + capitalize(body), parts, prefix, body, owners };
}
