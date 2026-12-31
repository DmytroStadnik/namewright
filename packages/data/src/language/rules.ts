import type { Group, GroupId } from "@namegen/core";

export type GroupRules = Pick<Group, "rules" | "maxCluster" | "allowedFinals">;

/** One consonant, with letter pairs such as "kh" counted as one. */
const ARABIC_CONSONANT = "(sh|ch|kh|th|gh|dh|[cdgkstz](?!h)|[bfhjlmnpqrvwx])";
const CONSONANT = "[bcdfghjklmnpqrstvwxz]";
/** Consonants that can't close a Korean syllable. */
const KOREAN_OPEN = "ch|kk|tt|pp|ss|jj|(?<!n)g|[bcdhjs]";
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
  celtic: {
    rules: [
      { pattern: "[sz]h", fix: "s", severity: "hard" },
      { pattern: "ph", fix: "f", severity: "hard" },
      { pattern: "z", fix: "s", severity: "soft" },
      { pattern: "k(?!h)", fix: "c", severity: "soft" },
    ],
    maxCluster: 4,
    allowedFinals: "any",
  },
  finnish: {
    rules: [
      { pattern: "[sz]h", fix: "s", severity: "hard" },
      { pattern: "w", fix: "v", severity: "hard" },
      { pattern: "(ts|th|ph|[cdgk]h|[bcdfghjkmpqvxz])$", fix: "$1i", severity: "hard" },
      { pattern: "b", fix: "p", severity: "soft" },
      { pattern: "g(?!h)", fix: "k", severity: "soft" },
      { pattern: "f", fix: "v", severity: "soft" },
    ],
    maxCluster: 3,
    allowedFinals: ["n", "s", "t", "r", "l"],
  },
  spanish: {
    rules: [
      { pattern: "sh", fix: "ch", severity: "hard" },
      { pattern: "[tz]h", fix: "t", severity: "hard" },
      { pattern: "ph", fix: "f", severity: "hard" },
      { pattern: "w", fix: "v", severity: "hard" },
      // "Stefan" -> "Estefan".
      { pattern: "^s(?=[bcdfgklmnpqtv])(?!ch)", fix: "es", severity: "hard" },
      { pattern: "k(?=[ei])", fix: "qu", severity: "soft" },
      { pattern: "k(?!h)", fix: "c", severity: "soft" },
    ],
    maxCluster: 3,
    allowedFinals: "any",
  },
  french: {
    rules: [
      { pattern: "sh", fix: "ch", severity: "hard" },
      { pattern: "zh", fix: "j", severity: "hard" },
      { pattern: "kh", fix: "c", severity: "hard" },
      { pattern: "w", fix: "v", severity: "hard" },
      { pattern: "k(?=[eiy])", fix: "qu", severity: "soft" },
      { pattern: "k(?!h)", fix: "c", severity: "soft" },
    ],
    maxCluster: 3,
    allowedFinals: "any",
  },
  basque: {
    rules: [
      { pattern: "ph", fix: "f", severity: "hard" },
      { pattern: "th", fix: "t", severity: "hard" },
      { pattern: "[sz]h", fix: "x", severity: "hard" },
      { pattern: "ch", fix: "tx", severity: "hard" },
      { pattern: "[vw]", fix: "b", severity: "hard" },
      { pattern: "c", fix: "k", severity: "soft" },
      // No Basque word opens with a single r.
      { pattern: "^r", fix: "err", severity: "soft" },
    ],
    maxCluster: 4,
    allowedFinals: "any",
  },
  turkish: {
    rules: [
      { pattern: "th", fix: "t", severity: "hard" },
      { pattern: "ph", fix: "f", severity: "hard" },
      { pattern: "zh", fix: "j", severity: "hard" },
      { pattern: "w", fix: "v", severity: "hard" },
      { pattern: `^${ARABIC_CONSONANT}(?=${CONSONANT})`, fix: "$1i", severity: "hard" },
      { pattern: "b$", fix: "p", severity: "soft" },
      { pattern: "d$", fix: "t", severity: "soft" },
    ],
    maxCluster: 3,
    allowedFinals: "any",
  },
  hebrew: {
    rules: [
      { pattern: "ph", fix: "f", severity: "hard" },
      { pattern: "th", fix: "t", severity: "hard" },
      { pattern: "zh", fix: "z", severity: "hard" },
      { pattern: "w", fix: "v", severity: "hard" },
      { pattern: "kh", fix: "ch", severity: "soft" },
      { pattern: "ts(?!h)", fix: "tz", severity: "soft" },
      { pattern: "c(?!h)", fix: "k", severity: "soft" },
      { pattern: "j", fix: "y", severity: "soft" },
    ],
    maxCluster: 3,
    allowedFinals: "any",
  },
  korean: {
    rules: [
      { pattern: "ph|f", fix: "p", severity: "hard" },
      { pattern: "v", fix: "b", severity: "hard" },
      { pattern: "zh|z", fix: "j", severity: "hard" },
      { pattern: "sh", fix: "s", severity: "hard" },
      { pattern: "th", fix: "t", severity: "hard" },
      { pattern: "kh|(?<!n)gh", fix: "k", severity: "hard" },
      { pattern: "dh", fix: "d", severity: "hard" },
      { pattern: "x", fix: "ks", severity: "hard" },
      { pattern: "c(?!h)|q", fix: "k", severity: "hard" },
      // One letter stands for l and r: r before a vowel, l elsewhere.
      { pattern: "r(?![aeiouwy])", fix: "l", severity: "hard" },
      { pattern: "^l", fix: "r", severity: "hard" },
      { pattern: "y(?![aeiou])", fix: "i", severity: "hard" },
      // These sound like k, t and p at the end of a name.
      { pattern: "(?<!n)g$", fix: "k", severity: "hard" },
      { pattern: "d$", fix: "t", severity: "hard" },
      { pattern: "b$", fix: "p", severity: "hard" },
      { pattern: "(ch|[hjs])$", fix: "$1i", severity: "hard" },
      { pattern: `(${KOREAN_OPEN})(?=${CONSONANT})(?!w|\\1)`, fix: "$1eu", severity: "hard" },
      { pattern: `^([kptmnr])(?=${CONSONANT})(?!w|\\1)`, fix: "$1eu", severity: "hard" },
    ],
    maxCluster: 3,
    allowedFinals: "any",
  },
  luganda: {
    rules: [
      { pattern: "[sz]h", fix: "s", severity: "hard" },
      { pattern: "th", fix: "t", severity: "hard" },
      { pattern: "ph", fix: "f", severity: "hard" },
      { pattern: "y$", fix: "i", severity: "hard" },
      // Only double consonants, m, n and glides may stand before or after another consonant.
      { pattern: "(ch|[kg]h|c(?!h)|[kg](?!h)|[bdfhjlpqrstvxz])(?=[bcdfghjklmnpqrstvxz])(?!\\1)", fix: "$1u", severity: "hard" },
      { pattern: `(${CONSONANT})$`, fix: "$1a", severity: "hard" },
    ],
    maxCluster: 3,
    allowedFinals: [],
  },
  yoruba: {
    rules: [
      { pattern: "ch|zh", fix: "sh", severity: "hard" },
      { pattern: "th", fix: "t", severity: "hard" },
      { pattern: "ph", fix: "f", severity: "hard" },
      { pattern: "y$", fix: "i", severity: "hard" },
      { pattern: "(sh|kh|gh|s(?!h)|k(?!h)|g(?![bh])|[bcdfhjlpqrtvxz])(?=[bcdfghjklmnpqrstvwxyz])(?!\\1)", fix: "$1i", severity: "hard" },
      { pattern: "([bcdfghjklmpqrstvwxz])$", fix: "$1i", severity: "hard" },
      { pattern: "v", fix: "f", severity: "soft" },
      { pattern: "z", fix: "s", severity: "soft" },
    ],
    maxCluster: 3,
    allowedFinals: ["n"],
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
