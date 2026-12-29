import { generateNames, type GeneratedName, type LockedPart, type Settings } from "@namegen/core";
import { dataset } from "@namegen/data";
import type { Controls } from "../storage/controls";
import { randomNumber } from "./random";
import { toMix } from "./sliders";

const COUNT = 10;

/** A list of names with the settings that gave it. */
export type Result = { settings: Settings; names: GeneratedName[] };

/** Makes a new list. Every call picks a new seed. */
export function makeNames(controls: Controls, locked: LockedPart[]): Result {
  const { amounts, groups, ...rest } = controls;
  const settings: Settings = {
    ...rest,
    mix: toMix(amounts, groups),
    locked,
    seed: randomNumber(),
    count: COUNT,
  };

  return { settings, names: generateNames(dataset, settings) };
}
