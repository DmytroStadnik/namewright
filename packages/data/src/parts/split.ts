import { DATA_CONFIG, type GroupId } from "@namegen/core";

/** Pairs that count as one consonant and are never cut. In "Ashildur", s and h are two. */
const UNITS: Record<GroupId, RegExp> = {
  slavic: /sh|ch|zh|kh|th|ts|./g,
  japanese: /sh|ch|zh|kh|th|ts|./g,
  norse: /th|./g,
  arabic: /sh|ch|kh|th|gh|dh|./g,
  anglosaxon: /th|./g,
  latin: /qu|ch|ph|th|rh|./g,
  greek: /ch|ph|th|rh|./g,
  celtic: /ch|th|dd|ll|rh|ff|./g,
  finnish: /./g,
  spanish: /ch|ll|rr|qu|ny|./g,
  // Vowels written together are one sound, as in "eau".
  french: /eau|oeu|ai|au|ei|eu|ie|oi|ou|ue|ui|ch|gn|ph|qu|th|./g,
  basque: /tx|tz|ts|rr|./g,
  turkish: /sh|ch|./g,
  luganda: /./g,
  yoruba: /gb|sh|./g,
  hebrew: /sh|ch|tz|./g,
  korean: /ng|ch|kk|tt|pp|ss|jj|./g,
};

/** Consonant groups that may open a syllable. A single consonant always may. */
const ONSETS: Record<GroupId, ReadonlySet<string>> = {
  slavic: new Set(
    (
      "sk st sl sm sn sp sv sr zd zl zm zn zv zr br bl dr gr gl gn kr kl kv kn pr pl tr tv vl vr " +
      "khr khl khv ml mr shk sht shl shm shn shp shv zhd chr str skr spr spl skl skv stv zdr"
    ).split(" "),
  ),
  norse: new Set(
    (
      "bj bl br dr dj fj fl fr gj gl gn gr hj hl hn hr hv kj kl kn kr kv lj mj nj pl pr sj sk sl sm sn " +
      "sp st sv thj thr thv tj tr tv skj skr spr stj str"
    ).split(" "),
  ),
  japanese: new Set(),
  arabic: new Set(),
  anglosaxon: new Set(
    (
      "bl br cl cn cr cw dr dw fl fr gl gn gr hl hn hr hw kl kn kr pl pr sc sk sl sm sn sp st sw " +
      "scr spr str thr thw tr tw wl wr"
    ).split(" "),
  ),
  latin: new Set("bl br cl cr dr fl fr gl gn gr pl pr phr phl sc sp st str scr spr tr thr chr".split(" ")),
  greek: new Set(
    (
      "bl br gl gn gr dr kl kn kr kt mn pl pn pr ps pt sk sm sp st str skl spl sph sth sch tl tr " +
      "phl phr phth chl chr chth thl thn thr"
    ).split(" "),
  ),
  celtic: new Set(
    "bl br cl cn cr dr fl fr gl gn gr gw kl kn kr pl pr sc sg sl sm sn sp st str tr chr gwl gwr thr".split(" "),
  ),
  french: new Set(
    "bl br cl cr dr fl fr gl gr pl pr tr vr sc sp st str chr phl phr thr".split(" "),
  ),
  finnish: new Set("kr pr tr".split(" ")),
  spanish: new Set("bl br cl cr dr fl fr gl gr pl pr tr".split(" ")),
  basque: new Set("bl br dr fl fr gl gr kl kr pl pr tr".split(" ")),
  turkish: new Set(),
  // Every syllable ends in a vowel, so all consonants between two vowels open the next one.
  luganda: new Set(
    (
      "bb dd ff gg jj kk ll mm nn pp ss tt vv zz mb mp mf mv nd ng nj nk ns nt nz nc bw dw gw jw kw lw mw " +
      "nw pw sw tw zw rw ggw kkw ssw ddw ttw zzw mbw mpw ndw ngw nkw nsw ntw njw nzw"
    ).split(" "),
  ),
  yoruba: new Set(),
  hebrew: new Set(),
  korean: new Set("gw kw hw dw sw jw tw rw mw bw nw chw".split(" ")),
};

/** Groups where y before a vowel belongs to the consonant in front of it, as in "nya". */
const GLIDES: readonly GroupId[] = ["slavic", "japanese", "luganda", "korean"];

/** In the other groups y is always a vowel. */
const Y_AS_CONSONANT: readonly GroupId[] = [
  "slavic", "japanese", "arabic", "spanish", "french", "basque", "turkish", "luganda",
  "yoruba", "hebrew", "korean",
];

/** Vowel pairs that form one syllable. */
const DIPHTHONGS: Partial<Record<GroupId, readonly string[]>> = {
  norse: ["ei", "ey", "au", "ae", "oy"],
  arabic: ["ai", "ei", "au"],
  anglosaxon: ["ae", "ea", "eo", "ie", "oe", "ei", "ai", "au", "iu", "uo"],
  latin: ["ae", "au", "oe", "eu"],
  greek: ["ai", "au", "ei", "eu", "oi", "ou", "yi"],
  celtic: ["ae", "ai", "ao", "au", "ea", "ei", "eo", "eu", "ia", "io", "iu", "oe", "oi", "ou", "ua", "ue", "ui"],
  finnish: [
    "aa", "ee", "ii", "oo", "uu", "yy", "ai", "ei", "oi", "ui", "yi", "au", "ou", "eu", "iu", "ay", "oy", "ie", "uo", "yo",
  ],
  spanish: ["ia", "ie", "io", "iu", "ua", "ue", "uo", "ui", "ai", "ei", "oi", "au", "eu"],
  basque: ["ai", "ei", "oi", "au", "eu"],
  hebrew: ["ai", "ei"],
  korean: ["ae", "eo", "eu", "oe"],
  luganda: ["aa", "ee", "ii", "oo", "uu", "ai"],
};

function mayOpenSyllable(units: string[], group: GroupId): boolean {
  // As in "jung-a". Names with n and g side by side, as in "in-gyu", are less common.
  if (group === "korean" && units[0] === "ng") {
    return false;
  }

  if (units.length <= 1) {
    return true;
  }

  if (units.at(-1) === "y" && GLIDES.includes(group)) {
    return units.length === 2 || mayOpenSyllable(units.slice(0, -1), group);
  }

  return ONSETS[group].has(units.join(""));
}

function findVowels(units: string[], group: GroupId): boolean[] {
  return units.map((unit, i) => {
    if (/^[aeiou]+$/.test(unit)) {
      return true;
    }

    if (unit !== "y") {
      return false;
    }

    if (!Y_AS_CONSONANT.includes(group)) {
      return true;
    }

    // Here it is a vowel only between consonants.
    const isVowel = (other: string | undefined) => /^[aeiou]+$/.test(other ?? "");

    return !isVowel(units[i - 1]) && !isVowel(units[i + 1]);
  });
}

/** Whether this vowel and the next one are a single long vowel or diphthong. */
function isVowelPair(units: string[], i: number, group: GroupId): boolean {
  const next = units[i + 1];

  if (group !== "japanese") {
    return DIPHTHONGS[group]?.includes(`${units[i]}${next}`) ?? false;
  }

  // "ou" and "uu", but not in "inoue".
  return next === "u" && (units[i] === "u" || (units[i] === "o" && units[i + 2] !== "e"));
}

/**
 * Joins single letters to a neighbour: the next one if it is single too ("ino-ue"),
 * otherwise the one before if the result isn't too long.
 */
function mergeSingles(syllables: string[]): string[] {
  const { maxPartLength } = DATA_CONFIG;
  const parts = [...syllables];
  let i = 0;

  while (i < parts.length && parts.length > 1) {
    const part = parts[i]!;

    if (part.length > 1) {
      i++;
      continue;
    }

    const before = parts[i - 1];
    const after = parts[i + 1];
    const useBefore =
      before !== undefined &&
      after?.length !== 1 &&
      (after === undefined || before.length < maxPartLength || after.length >= maxPartLength);

    if (useBefore) {
      parts.splice(i - 1, 2, before + part);
    } else {
      parts.splice(i, 2, part + after!);
    }
  }

  return parts;
}

/**
 * Cuts a converted name at syllable boundaries. Joining the result gives the name back.
 * A syllable can be longer than a part may be; the caller skips those.
 */
export function splitName(name: string, group: GroupId): string[] {
  const units = name.match(UNITS[group]) ?? [];
  const vowels = findVowels(units, group);
  const cuts: number[] = [];
  let last = -1;

  for (let i = 0; i < units.length; i++) {
    if (!vowels[i]) {
      continue;
    }

    if (last >= 0) {
      let cut = last + 1;

      while (cut < i && !mayOpenSyllable(units.slice(cut, i), group)) {
        cut++;
      }

      cuts.push(cut);
    }

    if (isVowelPair(units, i, group)) {
      i++;
    }

    last = i;
  }

  const edges = [0, ...cuts, units.length];
  const syllables = edges.slice(1).map((end, i) => units.slice(edges[i], end).join(""));

  return mergeSingles(syllables.filter((s) => s !== ""));
}
