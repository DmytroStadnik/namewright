import type { Group, GroupId } from "@namegen/core";

export type GroupRules = Pick<Group, "rules" | "maxCluster" | "allowedFinals">;

/** One consonant, with letter pairs such as "kh" counted as one. */
const ARABIC_CONSONANT = "(sh|ch|kh|th|gh|dh|[cdgkstz](?!h)|[bfhjlmnpqrvwx])";
const CONSONANT = "[bcdfghjklmnpqrstvwxz]";
/** What may follow a consonant in Japanese: a vowel, y plus a vowel, or the same consonant. */
const BREAKS = `(?=y?${CONSONANT}|y$)(?!\\1)`;

/** Rules run in this order. */
export const groupRules: Record<GroupId, GroupRules> = {
  slavic: {
    rules: [
      { pattern: "th", fix: "t", severity: "hard" },
      { pattern: "ph", fix: "f", severity: "hard" },
      { pattern: "w", fix: "v", severity: "hard" },
      { pattern: "ae", fix: "a", severity: "soft" },
    ],
    maxCluster: 4,
    allowedFinals: "any",
  },
  norse: {
    rules: [
      { pattern: "zh", fix: "s", severity: "hard" },
      { pattern: "sh", fix: "sk", severity: "soft" },
    ],
    maxCluster: 3,
    allowedFinals: "any",
  },
  arabic: {
    rules: [
      { pattern: "ph", fix: "f", severity: "hard" },
      { pattern: "p", fix: "b", severity: "hard" },
      { pattern: `^${ARABIC_CONSONANT}(?=${CONSONANT})`, fix: "$1i", severity: "hard" },
      { pattern: "e", fix: "i", severity: "soft" },
      { pattern: "o", fix: "u", severity: "soft" },
    ],
    maxCluster: 2,
    allowedFinals: "any",
  },
  anglosaxon: {
    rules: [
      { pattern: "zh", fix: "s", severity: "hard" },
      { pattern: "v", fix: "f", severity: "soft" },
    ],
    maxCluster: 4,
    allowedFinals: "any",
  },
  latin: {
    rules: [
      { pattern: "[sz]h", fix: "s", severity: "hard" },
      // The transformations can turn "us" into "uz".
      { pattern: "z$", fix: "s", severity: "hard" },
      { pattern: "w", fix: "v", severity: "hard" },
      { pattern: "k(?!h)", fix: "c", severity: "soft" },
    ],
    maxCluster: 3,
    allowedFinals: "any",
  },
  greek: {
    rules: [
      { pattern: "[sz]h", fix: "s", severity: "hard" },
      { pattern: "[vw]", fix: "b", severity: "hard" },
      { pattern: "j", fix: "i", severity: "hard" },
      // Greek words end in a vowel, n, r, s or x.
      { pattern: "([bcdfgklmptz]|[cpt]h)$", fix: "$1os", severity: "soft" },
    ],
    maxCluster: 3,
    allowedFinals: "any",
  },
  japanese: {
    rules: [
      { pattern: "l", fix: "r", severity: "hard" },
      { pattern: "ph", fix: "f", severity: "hard" },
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
