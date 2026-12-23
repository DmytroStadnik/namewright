export const GROUP_IDS = ["slavic", "norse", "japanese", "arabic"] as const;
export type GroupId = (typeof GROUP_IDS)[number];

/** Shares per group. Values are 0..1 and add up to 1. */
export type Mix = Record<GroupId, number>;

export type NameType = "character" | "clan" | "place" | "word";
export type Length = "short" | "medium" | "long";
export type Sound = "masculine" | "neutral" | "feminine";
export type Position = "start" | "mid" | "end";

export type Part = {
  text: string;
  positions: Position[];
  /** Relative frequency inside each group's own data. */
  weights: Record<GroupId, number>;
};

export type Affix = {
  text: string;
  slot: "prefix" | "ending";
  types: NameType[];
  sound?: "masculine" | "feminine";
  weights: Record<GroupId, number>;
};

export type Rule = {
  /** Regular expression source, matched against the lowercase name. */
  pattern: string;
  fix: string;
  severity: "hard" | "soft";
};

export type Group = {
  id: GroupId;
  /** Letter-triple counts; "^" marks the start of a name and "$" the end. */
  triples: Record<string, number>;
  rules: Rule[];
  maxCluster: number;
  allowedFinals: string[] | "any";
};

/** Everything the generator needs. Passed in, never imported by core. */
export type Dataset = {
  parts: Part[];
  affixes: Affix[];
  groups: Partial<Record<GroupId, Group>>;
};

/** A locked part keeps its original text and slot when the rest is rerolled. */
export type LockedPart = { index: number; text: string };

export type Settings = {
  mix: Mix;
  type: NameType;
  length: Length;
  sound: Sound;
  /** 0..100 */
  realism: number;
  locked: LockedPart[];
  seed: number;
  count: number;
};

export type GeneratedName = {
  text: string;
  /** Original parts, before joining and repair. */
  parts: string[];
  measuredMix: Mix;
  /** Largest gap between a measured and a chosen share, in points (0..100). */
  drift: number;
  edits: number;
};
