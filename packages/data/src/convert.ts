import type { GroupId } from "@namegen/core";

/** Country code for real Old Norse names, which modern Nordic lists don't use. */
export const OLD_NORSE = "NON";

type Replacer = (name: string) => string;

/** Replaces everything in one pass, so the output of one rule is never hit by another. */
function table(pairs: Record<string, string>): Replacer {
  const keys = Object.keys(pairs).sort((a, b) => b.length - a.length);
  const pattern = new RegExp(keys.join("|"), "g");
  return (name) => name.replace(pattern, (found) => pairs[found] ?? found);
}

const polishLetters = table({
  sz: "sh", cz: "ch", rz: "zh", ż: "zh", ch: "kh", w: "v", ł: "l", j: "y",
  ca: "tsa", ce: "tse", co: "tso", cu: "tsu", cy: "tsy", có: "tsó", cą: "tsą", cę: "tsę",
});
const czech = table({ ch: "kh", j: "y", ř: "r", c: "ts" });
const southSlavic = table({ j: "y", c: "ts", đ: "dzh" });
// The Macedonian names lost their accents, so a plain c stands for c with caron.
const macedonian = table({ j: "y", ch: "ch", c: "ch", đ: "dzh" });
const belarusian = table({ j: "y", ch: "kh", ŭ: "v" });

const BY_COUNTRY: Record<string, Replacer> = {
  PL: polishLetters,
  CZ: czech,
  SK: czech,
  HR: southSlavic,
  BA: southSlavic,
  SI: southSlavic,
  RS: southSlavic,
  ME: southSlavic,
  MK: macedonian,
  BY: belarusian,
};

const japanese = table({ ō: "ou", ū: "uu" });
const norse = table({ þ: "th", ð: "d", æ: "ae", œ: "oe", ø: "o" });
// "ou" is the French spelling of u, and ı the Turkish undotted i.
const arabic = table({ ou: "u", ı: "i" });
/** The article, also in its assimilated forms: "Al-Asir", "As-Samarai". */
const ARTICLE = /^(a[ldnrstz]|ash|el)-/;
const general = table({ š: "sh", č: "ch", ć: "ch", ž: "zh" });

/** Turns a name from a source list into plain a-z letters. */
export function convertName(name: string, group: GroupId, country: string): string {
  let text = name.normalize("NFC").toLowerCase();
  if (group === "slavic") text = BY_COUNTRY[country]?.(text) ?? text;
  if (group === "japanese") text = japanese(text);
  if (group === "norse") {
    text = norse(text);
    if (country === OLD_NORSE) text = text.replace(/([^aeiouyáéíóúýöǫ])r$/, "$1");
    if (country === "IS") text = text.replace(/([^aeiouyáéíóúýö])ur$/, "$1");
  }
  if (group === "arabic") text = arabic(text.replace(ARTICLE, ""));
  return general(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’ʻʼʾʿ`-]/g, "");
}
