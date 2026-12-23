import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRng, DATA_CONFIG, GROUP_IDS, type GroupId } from "@namegen/core";
import { convertName } from "./convert";
import { shuffle, type BuildOptions } from "./group";
import { findJmnedict, readJmnedict } from "./jmnedict";
import { addName, parseCsv, toNameList, withoutShared, type NameList } from "./sources";

const RAW = fileURLToPath(new URL("../raw", import.meta.url));

export type LoadedGroup = {
  id: GroupId;
  names: NameList;
  /** Names dropped because another group has them too. */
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

/** Reads the CSV files of one group: the starter list and the larger downloaded ones. */
function readLists(id: GroupId): NameList {
  const names = toNameList(parseCsv(readFileSync(`${RAW}/${id}.csv`, "utf8")), id);
  const extra: NameList = new Map();
  for (const file of [`wikidata-${id}.csv`, `wiktionary-${id}.csv`]) {
    if (!existsSync(`${RAW}/${file}`)) continue;
    const rows = parseCsv(readFileSync(`${RAW}/${file}`, "utf8"));
    for (const [name, kinds] of toNameList(rows, id, true)) {
      for (const kind of kinds) addName(extra, name, kind);
    }
  }
  const surnames = [...extra].filter(([, kinds]) => !kinds.has("given")).map(([name]) => name);
  const order = shuffle(surnames.sort(), createRng(DATA_CONFIG.holdoutSeed));
  const skip = new Set(order.slice(DATA_CONFIG.maxExtraSurnames));
  for (const [name, kinds] of extra) {
    if (!skip.has(name)) for (const kind of kinds) addName(names, name, kind);
  }
  return names;
}

/**
 * Reads, converts and filters the source lists of every group.
 * Without JMnedict only the Japanese group is incomplete.
 */
export async function loadNames({ jmnedict = true } = {}): Promise<LoadedGroup[]> {
  const lists = new Map(GROUP_IDS.map((id) => [id, readLists(id)]));
  const loaded: LoadedGroup[] = [];
  for (const id of GROUP_IDS) {
    const all = lists.get(id)!;
    const others = [...lists].filter(([other]) => other !== id).map(([, list]) => list);
    const names = withoutShared(all, others);
    const shared = all.size - names.size;
    if (id === "japanese" && jmnedict) await addJmnedict(names, others);
    const small = names.size < DATA_CONFIG.smallGroupSize;
    const minCount = small ? DATA_CONFIG.minPartCountSmall : DATA_CONFIG.minPartCount;
    loaded.push({ id, names, shared, options: { minCount, balanceKinds: id === "japanese" } });
  }
  return loaded;
}
