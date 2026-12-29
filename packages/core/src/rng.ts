export type Rng = () => number;

/** Mulberry32: small seeded generator returning values in [0, 1). */
export function createRng(seed: number): Rng {
  let state = seed >>> 0;

  return () => {
    state = (state + 0x6d2b79f5) >>> 0;

    let t = state;

    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);

    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Picks one item in proportion to its weight. Returns undefined if all weights are 0. */
export function pickWeighted<T>(
  items: readonly T[],
  weightOf: (item: T) => number,
  rng: Rng,
): T | undefined {
  const total = items.reduce((sum, item) => sum + weightOf(item), 0);

  if (total <= 0) {
    return undefined;
  }

  let left = rng() * total;
  let last: T | undefined;

  for (const item of items) {
    const weight = weightOf(item);

    if (weight <= 0) {
      continue;
    }

    last = item;
    left -= weight;

    if (left < 0) {
      return item;
    }
  }

  return last;
}
