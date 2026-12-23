import type { Affix, GroupId } from "@namegen/core";

function only(group: GroupId, weight: number): Affix["weights"] {
  return { slavic: 0, norse: 0, japanese: 0, arabic: 0, [group]: weight };
}

/** The weights of one call add up to 1, so a longer list doesn't dominate. */
function endings(
  group: GroupId,
  texts: string[],
  use: Pick<Affix, "types" | "sound">,
): Affix[] {
  return texts.map((text) => ({ text, slot: "ending", ...use, weights: only(group, 1 / texts.length) }));
}

export const affixes: Affix[] = [
  ...endings("slavic", ["ski", "enko", "ov", "vich", "chuk"], { types: ["clan"] }),
  ...endings("slavic", ["grad", "pol", "ovo", "itsa", "gora"], { types: ["place"] }),
  ...endings("slavic", ["mir", "slav", "dan", "bor", "rad"], { types: ["character"], sound: "masculine" }),
  ...endings("slavic", ["mila", "ana", "ina", "ena", "ka"], { types: ["character"], sound: "feminine" }),
  ...endings("japanese", ["moto", "mura", "saki", "shita", "naka"], { types: ["clan"] }),
  ...endings("japanese", ["yama", "kawa", "shima", "hama", "saka"], { types: ["place"] }),
  ...endings("japanese", ["ro", "ta", "ki", "to", "suke"], { types: ["character"], sound: "masculine" }),
  ...endings("japanese", ["ko", "mi", "ka", "na", "ne"], { types: ["character"], sound: "feminine" }),
];
