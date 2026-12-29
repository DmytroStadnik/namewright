import { mkdirSync, writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRng, type Position } from "@namegen/core";
import { buildGroup, holdBack } from "../parts/group";
import { loadNames } from "../sources/load";
import { splitName } from "../parts/split";

const OUT = fileURLToPath(new URL("../../generated", import.meta.url));

/** One line per part or triple keeps the diffs readable. */
function toJson(value: unknown): string {
  return JSON.stringify(value, null, 1) + "\n";
}

mkdirSync(`${OUT}/holdout`, { recursive: true });

for (const { id, names, shared, options } of await loadNames()) {
  const { used, heldBack } = holdBack(names);
  const data = buildGroup(id, used, options);

  writeFileSync(`${OUT}/${id}.json`, toJson(data));
  writeFileSync(`${OUT}/holdout/${id}.json`, toJson(heldBack));

  const kinds = new Map<string, number>();

  for (const set of names.values()) {
    for (const k of set) {
      kinds.set(k, (kinds.get(k) ?? 0) + 1);
    }
  }

  const at = (p: Position) => data.parts.filter((x) => p in x.weights).length;
  const rng = createRng(1);
  const pool = [...used.keys()].sort();
  const takeOne = () => pool.splice(Math.floor(rng() * pool.length), 1)[0]!;
  const samples = Array.from({ length: 20 }, takeOne);

  console.log(`\n== ${id}`);
  console.log(`names ${names.size} (${[...kinds].map(([k, n]) => `${k} ${n}`).join(", ")})`);
  console.log(`dropped as shared ${shared}, held back ${heldBack.length}, used ${used.size}`);
  console.log(`parts ${data.parts.length} seen at least ${options.minCount} times (start ${at("start")}, mid ${at("mid")}, end ${at("end")})`);
  console.log(`triples ${Object.keys(data.triples).length}`);
  console.log(`top 40: ${data.parts.slice(0, 40).map((p) => p.text).join(" ")}`);
  console.log(`splits: ${samples.map((name) => splitName(name, id).join("-")).join(", ")}`);
}
