/** Every tuning number lives here. */

/** Used by the build script in packages/data. */
export const DATA_CONFIG = {
  /** Share of names kept out of the data, to test the scorer on. */
  holdoutShare: 0.2,
  holdoutSeed: 20261223,
  /** How often a part must be seen in a position to be used there. */
  minPartCount: 3,
  /** Same, for groups with fewer names than `smallGroupSize`. */
  minPartCountSmall: 2,
  smallGroupSize: 1000,
  minPartLength: 2,
  maxPartLength: 4,
  /** Longest JMnedict name kept, counted after spelling conversion. */
  maxJmnedictLength: 10,
} as const;

export const GENERATE_CONFIG = {
  /** Parts per name, counting the ending or prefix. */
  partCount: { short: 2, medium: 3, long: 4 },
  /** Tries to find a part that fits its neighbours. The last one is kept if none does. */
  joinTries: 5,
  /** Vowels in a row that count as a bad join. */
  maxVowelRun: 2,
  /** Chance that a name gets an ending or prefix. */
  affixChance: { character: 0.85, clan: 0.85, place: 0.85, word: 0 },
  /** Replaces the character chance when the sound is neutral. */
  neutralAffixChance: 0.25,
  /** Tries per requested name before giving up on finding a new one. */
  uniqueTries: 20,
} as const;

export const SCORE_CONFIG = {
  /** Added to every triple count, so unseen triples aren't impossible. */
  smoothing: 0.1,
  /** How much a triple counts the evidence of the one next to it. */
  neighbour: 0.25,
  /** Sharpens the shares. Chosen with `pnpm calibrate`. */
  sharpness: 0.75,
} as const;

/** Used by `pnpm calibrate` in packages/data. */
export const CALIBRATION_CONFIG = {
  folds: 5,
  seed: 1,
  /** Most names tested per group and fold. */
  sample: 500,
  sharpnessSteps: [0.25, 0.375, 0.5, 0.625, 0.75, 1, 1.5, 2],
  /** Own-group share to reach in both groups: the target of 80% plus a margin. */
  minShare: 0.82,
} as const;
