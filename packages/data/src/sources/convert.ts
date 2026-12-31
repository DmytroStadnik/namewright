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
// "ий" at the end of a surname is one sound, as in "Zelensky". The soft sign is silent.
const ukrainian = table({
  а: "a", б: "b", в: "v", г: "h", ґ: "g", д: "d", е: "e", є: "ye", ж: "zh", з: "z", и: "y", ий: "y",
  і: "i", ї: "yi", й: "y", к: "k", л: "l", м: "m", н: "n", о: "o", п: "p", р: "r", с: "s", т: "t",
  у: "u", ф: "f", х: "kh", ц: "ts", ч: "ch", ш: "sh", щ: "shch", ь: "", ю: "yu", я: "ya",
  // Otherwise "зг" would read as "zh".
  зг: "zg",
});

const BY_COUNTRY: Record<string, Replacer> = {
  PL: polishLetters,
  CZ: czech,
  SK: czech,
  UA: ukrainian,
};

const japanese = table({ ō: "ou", ū: "uu" });
const norse = table({ þ: "th", ð: "d", æ: "ae", œ: "oe", ø: "o" });
// "ou" is the French spelling of u, and ı the Turkish undotted i.
const arabic = table({ ou: "u", ı: "i" });
/** The article, also in its assimilated forms: "Al-Asir", "As-Samarai". */
const ARTICLE = /^(a[ldnrstz]|ash|el)-/;
const general = table({ š: "sh", č: "ch", ć: "ch", ž: "zh" });

const oldEnglish = table({ þ: "th", ð: "th", ƿ: "w", æ: "ae", œ: "oe" });
const latin = table({ æ: "ae", œ: "oe", j: "i" });

const finnish = table({ å: "o" });
const spanish = table({ ñ: "ny" });
// Silent letters stay: they are what makes a name look French.
const french = table({ œ: "oe", æ: "ae", ç: "s" });
// Many Basque names are written the Spanish way: "Echeverria", "Torrontegui".
const basque = table({
  ch: "tx", ç: "z", v: "b", que: "ke", qui: "ki", gue: "ge", gui: "gi", ce: "ze", ci: "zi", c: "k", ñ: "n",
});
const turkish = table({ ş: "sh", ç: "ch", c: "j", ı: "i" });
/** The line below s can be a separate sign. */
const yoruba = table({ "ṣ": "sh", "s\u0329": "sh" });

/** A softened consonant is written with an h in Irish and Scottish Gaelic. */
const gaelic = table({ bh: "v", mh: "v", fh: "", dh: "d", gh: "g", sh: "h", ph: "f" });
const CELTIC: Record<string, Replacer> = {
  GA: gaelic,
  GD: gaelic,
  BR: table({ "c'h": "ch", "c’h": "ch", "cʼh": "ch" }),
  // The Welsh w is a vowel unless another vowel is beside it.
  CY: (name) => name.replace(/(?<![aeiouyâêîôûŵŷ])w(?![aeiouyâêîôûŵŷ])/g, "u"),
};

/** The sources spell differently: "Yitzhak" and "yitskhák", "Jonathan" and "yonatán". */
const hebrew = table({
  ch: "ch", kh: "ch", ck: "k", c: "k", q: "k", ts: "tz", j: "y", ph: "f", th: "t", w: "v",
});

const ONSETS = "g kk n d tt r m b pp s ss  j jj ch k t p h".split(" ");
const VOWELS = "a ae ya yae eo e yeo ye o wa wae oe yo u wo we wi yu eu ui i".split(" ");
/** As pronounced at the end of a syllable, where only seven consonants are left. */
const CODAS = " k k k n n n t l k m l l l p l m p p t t ng t t k t p t".split(" ");

/**
 * Hangul letters are stacked in blocks, one per syllable, that can be taken apart by number.
 * The spelling is the official one, with "eo" shortened to "u" where names often have it:
 * "Jeong" -> "Jung", "Hyeon" -> "Hyun". Otherwise many syllables are too long for a part.
 */
function korean(name: string): string {
  return name.replace(/[가-힣]/g, (block) => {
    const index = block.charCodeAt(0) - 0xac00;
    const onset = ONSETS[Math.floor(index / 588)]!;
    const vowel = VOWELS[Math.floor((index % 588) / 28)]!;
    const syllable = onset + vowel + CODAS[index % 28]!;

    return syllable
      .replace(/(?<=[^aeiou]y|ch)eo/, "u")
      .replace(/eo(?=ng)/, "u")
      // As in "Hee", which is said "hi".
      .replace(/(?<=[^aeiou])ui/, "i");
  });
}

const letters = (from: string, to: string) =>
  new Map([...from].map((letter, i) => [letter, to.split(" ")[i]!]));

const GOTHIC = letters("𐌰𐌱𐌲𐌳𐌴𐌵𐌶𐌷𐌸𐌹𐌺𐌻𐌼𐌽𐌾𐌿𐍀𐍂𐍃𐍄𐍅𐍆𐍇𐍈𐍉", "a b g d e q z h th i k l m n j u p r s t w f x hw o");
const GREEK = letters("αβγδεζηθικλμνξοπρσςτυφχψω", "a b g d e z e th i k l m n x o p r s s t y ph ch ps o");

function gothic(name: string): string {
  const text = [...name].map((letter) => GOTHIC.get(letter) ?? letter).join("");

  // "ei" was a long i, and "gg" sounded as in "finger".
  return text.replace(/ei/g, "i").replace(/g(?=[gkq])/g, "n");
}

const ROUGH_BREATHING = "\u0314";

function greek(name: string): string {
  const marked = name.normalize("NFD");
  // The mark for an h at the start sits on the first or second vowel, or on an r.
  const breathing = marked.slice(0, 5).includes(ROUGH_BREATHING);
  const plain = marked.replace(/\p{M}/gu, "").replace(/γ(?=[γκξχ])/g, "ν");
  const text = plain
    .replace(/([αεοη])υ/g, "$1u")
    .replace(/./gu, (letter) => GREEK.get(letter) ?? letter);

  if (!breathing) {
    return text;
  }

  return text.startsWith("r") ? text.replace("r", "rh") : `h${text}`;
}

/** Turns a name from a source list into plain a-z letters. */
export function convertName(name: string, group: GroupId, country: string): string {
  let text = name.normalize("NFC").toLowerCase();

  if (group === "slavic") {
    text = BY_COUNTRY[country]?.(text) ?? text;
  }

  if (group === "japanese") {
    text = japanese(text);
  }

  if (group === "norse") {
    text = norse(text);

    if (country === OLD_NORSE) {
      text = text.replace(/([^aeiouyáéíóúýöǫ])r$/, "$1");
    }

    if (country === "IS") {
      text = text.replace(/([^aeiouyáéíóúýö])ur$/, "$1");
    }
  }

  if (group === "anglosaxon") {
    text = country === "GOT" ? gothic(text) : oldEnglish(text);
  }

  if (group === "celtic") {
    text = (CELTIC[country]?.(text) ?? text).replace(/^mc/, "mac");
  }

  if (group === "finnish") {
    text = finnish(text);
  }

  if (group === "spanish") {
    text = spanish(text);
  }

  if (group === "french") {
    text = french(text);
  }

  if (group === "basque") {
    text = basque(text.replace(/[íéáóú]/g, (v) => v.normalize("NFD").charAt(0)));
  }

  if (group === "turkish") {
    text = turkish(text);
  }

  if (group === "hebrew") {
    // Doubled letters and a silent h at the end come and go: "Yossef", "Navah".
    text = hebrew(text)
      .replace(/([bdfgklmnprstvz])\1/g, "$1")
      .replace(/(?<=a)h$/, "");
  }

  if (group === "korean") {
    text = korean(text);
  }

  if (group === "yoruba") {
    text = yoruba(text);
  }

  if (group === "latin") {
    text = latin(text);
  }

  if (group === "greek") {
    text = greek(text);
  }

  if (group === "arabic") {
    text = arabic(text.replace(ARTICLE, ""));
  }

  return general(text)
    .normalize("NFD")
    .replace(/[\u0300-\u036f'’ʻʼʾʿ`-]/g, "");
}
