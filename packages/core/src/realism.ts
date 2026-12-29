import { REALISM_CONFIG } from "./config";
import type { Settings } from "./types";

export type RealismLevel = (typeof REALISM_CONFIG.levels)[number];

export function realismLevel(realism: number): RealismLevel {
  const { levels } = REALISM_CONFIG;

  // Whole numbers only, so nothing falls between two levels.
  return levels.find((level) => Math.round(realism) <= level.upTo) ?? levels[2];
}

function between({ at0, at100 }: { at0: number; at100: number }, realism: number): number {
  return at0 + (at100 - at0) * Math.min(1, Math.max(0, realism / 100));
}

export function transformChance({ realism }: Settings): number {
  return between(REALISM_CONFIG.transformChance, realism);
}

export function affixChance({ type, sound, realism }: Settings): number {
  if (type === "word") {
    return 0;
  }

  const chance = between(REALISM_CONFIG.affixChance, realism);
  const neutral = type === "character" && sound === "neutral";

  return neutral ? chance * REALISM_CONFIG.neutralAffixFactor : chance;
}
