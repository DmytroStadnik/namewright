import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { DATA_CONFIG, GROUP_IDS, type GroupId } from "@namegen/core";
import { convertName } from "./convert";
import type { BuildOptions } from "./group";
import { findJmnedict, readJmnedict } from "./jmnedict";
import { addName, parseCsv, toNameList, withoutShared, type NameList } from "./sources";

const RAW = fileURLToPath(new URL("../raw", import.meta.url));
const BUILT: GroupId[] = ["slavic", "japanese"];

export type LoadedGroup = {
  id: GroupId;
  names: NameList;
  /** CSV names dropped because another group has them too. */
  shared: number;
  options: BuildOptions;
};

async function addJmnedict(names: NameList, others: NameList[]): Promise<void> {
  const path = findJmnedict(RAW);
  if (!path) {
    console.warn("JMnedict not found in raw/: the Japanese data will be much smaller.");
    return;
  }
  const found: NameList = new Map();
  for await (const { name, kind, country } of readJmnedict(path)) {
    const text = convertName(name, "japanese", country);
    if (text.length >= DATA_CONFIG.minPartLength && text.length <= DATA_CONFIG.maxJmnedictLength) {
      addName(found, text, kind);
    }
  }
  // Dropped from the Japanese side only: JMnedict never removes a name from another group.
  for (const [name, kinds] of withoutShared(found, others)) {
    for (const kind of kinds) addName(names, name, kind);
  }
}

/** Reads, converts and filters the source lists of every group that gets built. */
export async function loadNames(): Promise<LoadedGroup[]> {
  const lists = new Map(
    GROUP_IDS.map((id) => [id, toNameList(parseCsv(readFileSync(`${RAW}/${id}.csv`, "utf8")), id)]),
  );
  const loaded: LoadedGroup[] = [];
  for (const id of BUILT) {
    const all = lists.get(id)!;
    const others = [...lists].filter(([other]) => other !== id).map(([, list]) => list);
    const names = withoutShared(all, others);
    const shared = all.size - names.size;
    if (id === "japanese") await addJmnedict(names, others);
    const small = names.size < DATA_CONFIG.smallGroupSize;
    const minCount = small ? DATA_CONFIG.minPartCountSmall : DATA_CONFIG.minPartCount;
    loaded.push({ id, names, shared, options: { minCount, balanceKinds: id === "japanese" } });
  }
  return loaded;
}
