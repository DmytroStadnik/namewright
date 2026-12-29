import { GROUP_IDS, type GroupId, type Mix } from "@namegen/core";

/** Whole percents per group, always adding up to 100. */
export type Percents = Record<GroupId, number>;

const TOTAL = 100;

/** Splits `total` in proportion to the weights, in whole numbers that add up exactly. */
function divide(total: number, weights: number[]): number[] {
  const sum = weights.reduce((a, b) => a + b, 0);
  const exact = weights.map((w) => (sum > 0 ? (total * w) / sum : total / weights.length));
  const result = exact.map(Math.floor);
  const left = total - result.reduce((a, b) => a + b, 0);
  // The largest fractions get the points lost to rounding.
  const order = exact.map((value, i) => ({ i, rest: value - result[i]! }));

  order.sort((a, b) => b.rest - a.rest || a.i - b.i);

  for (const { i } of order.slice(0, left)) {
    result[i]!++;
  }

  return result;
}

/** Turns any weights into valid percents for the available groups. The rest get 0. */
export function toPercents(weights: Partial<Percents>, available: readonly GroupId[]): Percents {
  const safe = available.map((id) => {
    const value = weights[id];

    return typeof value === "number" && Number.isFinite(value) && value > 0 ? value : 0;
  });
  const shares = divide(TOTAL, safe);

  return Object.fromEntries(
    GROUP_IDS.map((id) => [id, shares[available.indexOf(id)] ?? 0]),
  ) as Percents;
}

/** Sets one slider and rescales the others in proportion. */
export function moveSlider(
  percents: Percents,
  available: readonly GroupId[],
  moved: GroupId,
  value: number,
): Percents {
  const others = available.filter((id) => id !== moved);

  if (others.length === 0) {
    return toPercents({ [moved]: 1 }, available);
  }

  const next = Math.min(TOTAL, Math.max(0, Math.round(value)));
  const shares = divide(TOTAL - next, others.map((id) => percents[id]));

  return {
    ...percents,
    [moved]: next,
    ...Object.fromEntries(others.map((id, i) => [id, shares[i]])),
  };
}

/** Adds a group with an equal share. The others keep their proportions. */
export function addGroup(percents: Percents, groups: readonly GroupId[], added: GroupId): Percents {
  const next = [...groups, added];

  return moveSlider(percents, next, added, TOTAL / next.length);
}

export function toMix(percents: Percents): Mix {
  return Object.fromEntries(GROUP_IDS.map((id) => [id, percents[id] / TOTAL])) as Mix;
}
