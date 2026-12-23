import type { Group, GroupId } from "@namegen/core";

export type GroupRules = Pick<Group, "rules" | "maxCluster" | "allowedFinals">;

const CONSONANT = "[bcdfghjklmnpqrstvwxz]";
/** What may follow a consonant in Japanese: a vowel, y plus a vowel, or the same consonant. */
const BREAKS = `(?=y?${CONSONANT}|y$)(?!\\1)`;

/** Rules run in this order. */
export const groupRules: Partial<Record<GroupId, GroupRules>> = {
  slavic: {
    rules: [
      { pattern: "th", fix: "t", severity: "hard" },
      { pattern: "w", fix: "v", severity: "hard" },
      { pattern: "ae", fix: "a", severity: "soft" },
    ],
    maxCluster: 4,
    allowedFinals: "any",
  },
  japanese: {
    rules: [
      { pattern: "l", fix: "r", severity: "hard" },
      // A y without a vowel after it is a vowel itself: "myko" -> "miko".
      { pattern: "y(?![aeiou])", fix: "i", severity: "hard" },
      // "ts", "th" and "tch" stay.
      { pattern: `(t(?!s|h|ch)|d)${BREAKS}`, fix: "$1o", severity: "hard" },
      { pattern: `(sh|ch|zh|kh|th|ts|[ckzs](?!h)|[bfgjmpqrvwx]|(?<![sczkt])h)${BREAKS}`, fix: "$1u", severity: "hard" },
      { pattern: "([td])$", fix: "$1o", severity: "hard" },
      { pattern: "(sh|ch|zh|kh|th|ts|[bcfghjkmpqrsvwxz])$", fix: "$1u", severity: "hard" },
      { pattern: "v", fix: "b", severity: "soft" },
    ],
    maxCluster: 2,
    allowedFinals: ["n"],
  },
};
