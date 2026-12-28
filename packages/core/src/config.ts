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
  /** Most surnames taken from the downloaded lists of a group, so they don't crowd out the given names. */
  maxExtraSurnames: 3000,
} as const;

export const GENERATE_CONFIG = {
  /** Parts per name, counting the ending or prefix. */
  partCount: { short: 2, medium: 3, long: 4 },
  /** Tries to find a part that fits its neighbours. The last one is kept if none does. */
  joinTries: 5,
  /** Vowels in a row that count as a bad join. */
  maxVowelRun: 2,
  batchSize: 60,
  maxBatches: 5,
  /** Largest share of a list that may end in the same part. */
  sameEndingShare: 0.3,
  /** Same for the last two letters, so "nus", "dus" and "lus" don't fill a Latin list. */
  sameLettersShare: 0.5,
  /** Same for the first two letters, not counting a prefix. */
  sameStartShare: 0.2,
  /** Largest share of a list with any prefix, such as "Dar " or "Castra ". */
  prefixShare: 0.3,
  /** Same, for one and the same prefix. Separate words stand out more than endings. */
  samePrefixShare: 0.1,
} as const;

/** What the realism setting changes. Chances run in a straight line from 0 to 100. */
export const REALISM_CONFIG = {
  /** Chance that a part gets transformed. */
  transformChance: { at0: 0.5, at100: 0 },
  /** Chance that a name gets an ending or prefix. */
  affixChance: { at0: 0.3, at100: 0.95 },
  /** Multiplies the ending chance of characters with a neutral sound. */
  neutralAffixFactor: 0.3,
  /**
   * `familiarity` is how many points of drift a name may have extra when its letters are
   * ten times as common. Below 0, unusual names are preferred.
   */
  levels: [
    { upTo: 33, softRules: false, maxEdits: 1, maxDrift: 30, familiarity: -15, keepBroken: true },
    { upTo: 66, softRules: false, maxEdits: 2, maxDrift: 20, familiarity: 5, keepBroken: false },
    { upTo: 100, softRules: true, maxEdits: 3, maxDrift: 25, familiarity: 20, keepBroken: false },
  ],
  /**
   * With one group every part is its own already, and many real names sound a bit like
   * another group. So a name only has to sound more like its group than like any other, and
   * its drift counts less in the ranking. The strict limits left the same few names.
   */
  singleGroup: { maxDrift: 50, driftWeight: 0.25 },
} as const;

/** How often each transformation is used, compared with the others. */
export const TRANSFORM_WEIGHTS = { vowel: 40, consonant: 35, reverse: 25 } as const;

export const SCORE_CONFIG = {
  /** Added to every triple count, so unseen triples aren't impossible. */
  smoothing: 0.1,
  /** How much a triple counts the evidence of the one next to it. */
  neighbour: 0.25,
  /** Sharpens the shares. Chosen with `pnpm calibrate`. */
  sharpness: 1.5,
  /** Frequency given to a triple no chosen group has, when measuring familiarity. */
  unseenFrequency: 1e-6,
} as const;

/** Used by `pnpm calibrate` in packages/data. */
export const CALIBRATION_CONFIG = {
  folds: 5,
  seed: 1,
  /** Most names tested per group and fold. */
  sample: 500,
  sharpnessSteps: [0.5, 0.75, 1, 1.5, 2, 3],
  neighbourSteps: [0.25, 0.35, 0.5],
  /** Own-group share to reach in every pair of groups. Matches `TARGETS` in packages/data. */
  minShare: 0.72,
} as const;
