import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRng, DATA_CONFIG, GROUP_IDS, type GroupId } from "@namegen/core";
import { convertName } from "./convert";
import { buildGroup, holdBack } from "./group";
import { findJmnedict, readJmnedict } from "./jmnedict";
import { addName, parseCsv, toNameList, withoutShared, type NameList } from "./sources";
import { splitName } from "./split";

const RAW = fileURLToPath(new URL("../raw", import.meta.url));
const OUT = fileURLToPath(new URL("../generated", import.meta.url));
const BUILT: GroupId[] = ["slavic", "japanese"];

const readCsv = (id: GroupId) => toNameList(parseCsv(readFileSync(`${RAW}/${id}.csv`, "utf8")), id);
const lists = new Map(GROUP_IDS.map((id) => [id, readCsv(id)]));
const othersOf = (id: GroupId) => [...lists].filter(([other]) => other !== id).map(([, l]) => l);

async function addJmnedict(names: NameList): Promise<void> {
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
  for (const [name, kinds] of withoutShared(found, othersOf("japanese"))) {
    for (const kind of kinds) addName(names, name, kind);
  }
}

/** One line per part or triple keeps the diffs readable. */
function toJson(value: unknown): string {
  return JSON.stringify(value, null, 1) + "\n";
}

mkdirSync(`${OUT}/holdout`, { recursive: true });
for (const id of BUILT) {
  const all = lists.get(id)!;
  const names = withoutShared(all, othersOf(id));
  const shared = all.size - names.size;
  if (id === "japanese") await addJmnedict(names);

  const small = names.size < DATA_CONFIG.smallGroupSize;
  const minCount = small ? DATA_CONFIG.minPartCountSmall : DATA_CONFIG.minPartCount;
  const { used, heldBack } = holdBack(names);
  const data = buildGroup(id, used, { minCount, balanceKinds: id === "japanese" });
  writeFileSync(`${OUT}/${id}.json`, toJson(data));
  writeFileSync(`${OUT}/holdout/${id}.json`, toJson(heldBack));

  const kinds = new Map<string, number>();
  for (const set of names.values()) for (const k of set) kinds.set(k, (kinds.get(k) ?? 0) + 1);
  const at = (p: string) => data.parts.filter((x) => (x.positions as string[]).includes(p)).length;
  const rng = createRng(1);
  const pool = [...used.keys()].sort();
  const samples = Array.from({ length: 20 }, () => pool.splice(Math.floor(rng() * pool.length), 1)[0]!);

  console.log(`\n== ${id}`);
  console.log(`names ${names.size} (${[...kinds].map(([k, n]) => `${k} ${n}`).join(", ")})`);
  console.log(`csv names dropped as shared ${shared}, held back ${heldBack.length}, used ${used.size}`);
  console.log(`parts ${data.parts.length} seen at least ${minCount} times (start ${at("start")}, mid ${at("mid")}, end ${at("end")})`);
  console.log(`triples ${Object.keys(data.triples).length}`);
  console.log(`top 40: ${data.parts.slice(0, 40).map((p) => p.text).join(" ")}`);
  console.log(`splits: ${samples.map((name) => splitName(name, id).join("-")).join(", ")}`);
}
