import type { Affix, GroupId } from "@namegen/core";

function only(group: GroupId, weight: number): Affix["weights"] {
  return { slavic: 0, norse: 0, japanese: 0, arabic: 0, [group]: weight };
}

/** The weights of one call add up to 1, so a longer list doesn't dominate. */
function affixSet(
  group: GroupId,
  texts: string[],
  use: Pick<Affix, "types" | "sound">,
): Affix[] {
  return texts.map((text) => {
    // Prefixes are written with their separator: "Dar ", "al-".
    const slot = /[ -]$/.test(text) ? "prefix" : "ending";
    return { text, slot, ...use, weights: only(group, 1 / texts.length) };
  });
}

type AffixTable = Record<"clan" | "place" | "masculine" | "feminine", string[]>;

const TABLES: Record<GroupId, AffixTable> = {
  slavic: {
    clan: ["ski", "enko", "ov", "vich", "chuk"],
    place: ["grad", "pol", "ovo", "itsa", "gora"],
    masculine: ["mir", "slav", "dan", "bor", "rad"],
    feminine: ["mila", "ana", "ina", "ena", "ka"],
  },
  norse: {
    clan: ["son", "sen", "ing", "ung", "gard"],
    place: ["heim", "vik", "dal", "fjord", "borg"],
    masculine: ["ulf", "ar", "mund", "grim", "bjorn"],
    feminine: ["dis", "hild", "run", "frid", "ny"],
  },
  japanese: {
    clan: ["moto", "mura", "saki", "shita", "naka"],
    place: ["yama", "kawa", "shima", "hama", "saka"],
    masculine: ["ro", "ta", "ki", "to", "suke"],
    feminine: ["ko", "mi", "ka", "na", "ne"],
  },
  arabic: {
    clan: ["al-", "Bani ", "Abu ", "Ibn ", "awi"],
    place: ["Dar ", "Wadi ", "Bir ", "Jebel ", "iya"],
    masculine: ["im", "ir", "id", "ud", "an"],
    feminine: ["a", "iya", "ima", "ina", "ada"],
  },
};

export const affixes: Affix[] = (Object.entries(TABLES) as [GroupId, AffixTable][]).flatMap(
  ([group, { clan, place, masculine, feminine }]) => [
    ...affixSet(group, clan, { types: ["clan"] }),
    ...affixSet(group, place, { types: ["place"] }),
    ...affixSet(group, masculine, { types: ["character"], sound: "masculine" }),
    ...affixSet(group, feminine, { types: ["character"], sound: "feminine" }),
  ],
);
