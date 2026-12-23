import { GENERATE_CONFIG } from "./config";
import { createRng, pickWeighted, type Rng } from "./rng";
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

type Slot = { text: string; role: "prefix" | "part" | "ending" };

const VOWEL = /[aeiou]/;
const VOWEL_RUN = new RegExp(`[aeiou]{${GENERATE_CONFIG.maxVowelRun + 1}}`);

function mixWeight(weights: Record<GroupId, number>, mix: Mix): number {
  return GROUP_IDS.reduce((sum, id) => sum + mix[id] * weights[id], 0);
}

function capitalize(text: string): string {
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function joinTwo(before: string, slot: Slot): string {
  let left = before;
  if (slot.role === "ending" && left.length > 1 && VOWEL.test(slot.text.charAt(0)) && VOWEL.test(left.slice(-1))) {
    left = left.slice(0, -1);
  }
  return left.slice(-1) === slot.text.charAt(0) ? left + slot.text.slice(1) : left + slot.text;
}

/** Joins everything after the prefix, in lowercase. */
function joinBody(slots: Slot[]): string {
  return slots.filter((slot) => slot.role !== "prefix").reduce((text, slot) => joinTwo(text, slot), "");
}

function affixesFor(dataset: Dataset, { type, sound }: Settings): Affix[] {
  return dataset.affixes.filter(
    (affix) =>
      affix.types.includes(type) &&
      (type !== "character" || sound === "neutral" || !affix.sound || affix.sound === sound),
  );
}

function affixChance({ type, sound }: Settings): number {
  if (type === "character" && sound === "neutral") return GENERATE_CONFIG.neutralAffixChance;
  return GENERATE_CONFIG.affixChance[type];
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
    if (index === 0 && isAffix("prefix")) return "prefix";
    if (index === count - 1 && isAffix("ending")) return "ending";
    return "part";
  };
  for (const { index, text } of settings.locked) {
    if (index >= 0 && index < count) slots[index] = { text, role: roleOf(text, index) };
  }

  // Always drawn, so locking a part doesn't shift the rest of the sequence.
  const wanted = rng() < affixChance(settings);
  if (!wanted || slots.some((slot) => slot && slot.role !== "part")) return slots;
  const slotIndex = (affix: Affix) => (affix.slot === "prefix" ? 0 : count - 1);
  const free = affixesFor(dataset, settings).filter((affix) => !slots[slotIndex(affix)]);
  const affix = pickWeighted(free, (a) => mixWeight(a.weights, settings.mix), rng);
  if (affix) slots[slotIndex(affix)] = { text: affix.text, role: affix.slot };
  return slots;
}

function fits(slots: (Slot | undefined)[], index: number): boolean {
  const text = slots[index]!.text;
  if (slots[index - 1]?.text === text || slots[index + 1]?.text === text) return false;
  const known = slots.slice(0, index + 2).filter((slot) => slot !== undefined);
  return !VOWEL_RUN.test(joinBody(known));
}

/** Builds one name from weighted parts. Repair and scoring come later. */
export function buildCandidate(dataset: Dataset, settings: Settings, rng: Rng): Candidate {
  const slots = fixedSlots(dataset, settings, rng);
  const first = slots[0]?.role === "prefix" ? 1 : 0;
  for (let i = first; i < slots.length; i++) {
    if (slots[i]) continue;
    const position: Position = i === first ? "start" : i === slots.length - 1 ? "end" : "mid";
    for (let tries = 0; tries < GENERATE_CONFIG.joinTries; tries++) {
      const part = pickWeighted(
        dataset.parts,
        (p) => mixWeight(p.weights[position], settings.mix),
        rng,
      );
      if (!part) throw new Error("No name parts for this mix");
      slots[i] = { text: part.text, role: "part" };
      if (fits(slots, i)) break;
    }
  }
  const all = slots as Slot[];
  const prefix = all[0]!.role === "prefix" ? all[0]!.text : "";
  return { text: prefix + capitalize(joinBody(all)), parts: all.map((slot) => slot.text) };
}

/** Builds up to `settings.count` different names. The same settings and seed give the same names. */
export function buildCandidates(dataset: Dataset, settings: Settings): Candidate[] {
  const rng = createRng(settings.seed);
  const found = new Map<string, Candidate>();
  const maxTries = settings.count * GENERATE_CONFIG.uniqueTries;
  for (let tries = 0; tries < maxTries && found.size < settings.count; tries++) {
    const candidate = buildCandidate(dataset, settings, rng);
    if (!found.has(candidate.text)) found.set(candidate.text, candidate);
  }
  return [...found.values()];
}
