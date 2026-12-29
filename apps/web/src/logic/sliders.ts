import { perGroup, type GroupId, type Mix } from "@namegen/core";

/** Where each group's slider stands, from 0 to 1. The sliders don't affect each other. */
export type Amounts = Partial<Record<GroupId, number>>;

/** Where the slider of a newly added group starts. */
export const NEW_AMOUNT = 0.5;

/**
 * Turns the sliders into shares that add up to 1: a group's share is its part of the total.
 * With every slider at 0, all groups count the same.
 */
export function toMix(amounts: Amounts, groups: readonly GroupId[]): Mix {
  const total = groups.reduce((sum, id) => sum + (amounts[id] ?? 0), 0);
  const shares = groups.map((id) => [
    id,
    total > 0 ? (amounts[id] ?? 0) / total : 1 / groups.length,
  ]);

  return perGroup(Object.fromEntries(shares) as Amounts);
}
