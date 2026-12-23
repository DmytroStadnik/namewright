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
