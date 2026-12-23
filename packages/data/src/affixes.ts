import type { Affix, GroupId } from "@namegen/core";

function only(group: GroupId): Affix["weights"] {
  return { slavic: 0, norse: 0, japanese: 0, arabic: 0, [group]: 1 };
}

function endings(
  group: GroupId,
  texts: string[],
  use: Pick<Affix, "types" | "sound">,
): Affix[] {
  return texts.map((text) => ({ text, slot: "ending", ...use, weights: only(group) }));
}

export const affixes: Affix[] = [
  ...endings("slavic", ["ski", "enko"], { types: ["clan"] }),
  ...endings("slavic", ["grad", "pol"], { types: ["place"] }),
  ...endings("slavic", ["mir", "slav"], { types: ["character"], sound: "masculine" }),
  ...endings("slavic", ["mila", "ana"], { types: ["character"], sound: "feminine" }),
  ...endings("japanese", ["moto", "mura"], { types: ["clan"] }),
  ...endings("japanese", ["yama", "kawa"], { types: ["place"] }),
  ...endings("japanese", ["ro", "ta"], { types: ["character"], sound: "masculine" }),
  ...endings("japanese", ["ko", "mi"], { types: ["character"], sound: "feminine" }),
];
