export const GROUP_IDS = [
  "slavic",
  "norse",
  "anglosaxon",
  "celtic",
  "finnish",
  "latin",
  "greek",
  "spanish",
  "french",
  "basque",
  "turkish",
  "arabic",
  "hebrew",
  "luganda",
  "yoruba",
  "japanese",
  "korean",
] as const;
export type GroupId = (typeof GROUP_IDS)[number];

/** A number for every group: the given ones, and 0 for the rest. */
export function perGroup(values: Partial<Record<GroupId, number>> = {}): Record<GroupId, number> {
  const entries = GROUP_IDS.map((id) => [id, values[id] ?? 0]);

  return Object.fromEntries(entries) as Record<GroupId, number>;
}

/** Shares per group. Values are 0..1 and add up to 1. */
export type Mix = Record<GroupId, number>;

export type NameType = "character" | "clan" | "place" | "word";
export type Length = "short" | "medium" | "long";
export type Sound = "masculine" | "neutral" | "feminine";
export type Position = "start" | "mid" | "end";

export type Part = {
  text: string;
  /** How often each group uses the part in that position. Each group adds up to 1 per position. */
  weights: Record<Position, Record<GroupId, number>>;
};

export type Affix = {
  /** Prefixes include their capital and separator: "Dar ", "al-". */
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

/**
 * A locked part keeps its original text and slot when the rest is rerolled.
 * An ending or prefix counts as a part.
 */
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

/** A name as built from parts, before scoring and repair. */
export type Candidate = {
  text: string;
  /** Parts before joining and repair. A transformed part is listed in its new form. */
  parts: string[];
};

/** Letters of a finished name that came from the same part. */
export type Segment = {
  text: string;
  /** Index in `parts`. */
  part: number;
};

export type GeneratedName = Candidate & {
  /** The text cut up by part. Joining the segments gives the text back. */
  segments: Segment[];
  measuredMix: Mix;
  /** Largest gap between a measured and a chosen share, in points (0..100). */
  drift: number;
  edits: number;
};
