import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createRng, DATA_CONFIG, GROUP_IDS, type GroupId } from "@namegen/core";
import { convertName } from "./convert";
import { shuffle, type BuildOptions } from "../parts/group";
import { findJmnedict, readJmnedict } from "./jmnedict";
import {
  addName,
  parseCsv,
  soundsForeign,
  toNameList,
  withoutShared,
  type Kind,
  type NameList,
  type RawName,
} from "./nameList";

const RAW = fileURLToPath(new URL("../../raw", import.meta.url));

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
    for (const kind of kinds) {
      addName(names, name, kind);
    }
  }
}

const LATIN_ENDING = /(i?us|e?us|a|es|o|on|as|is|e)$/;
const GREEK_ENDING = /(i?os|e?us|a|es|o|on|as|is|e)$/;

const BORROWED = /[yz]|[ptcr]h/;

/** The part of a Greek or Latin name that stays the same when it moves between the two. */
function classicalStem(name: string, ending: RegExp): string {
  return name
    .replace(ending, "")
    .replace(/ae/g, "ai")
    .replace(/oe/g, "oi")
    .replace(/ou/g, "u")
    .replace(/c(?!h)/g, "k")
    .replace(/ei/g, "i");
}

/**
 * Many Greek names also have a Latin form, such as Hippolytus. A family name or byname is
 * Roman and leaves the Greek list; any other name is Greek and leaves the Latin list. So does
 * a Latin given name with letters that Latin used for borrowed words.
 */
function separateClassical(latin: NameList, greek: NameList): void {
  const minStem = 3;
  const stems = new Map<string, string[]>();

  for (const name of greek.keys()) {
    const stem = classicalStem(name, GREEK_ENDING);

    if (stem.length >= minStem) {
      stems.set(stem, [...(stems.get(stem) ?? []), name]);
    }
  }

  for (const [name, kinds] of latin) {
    const twins = stems.get(classicalStem(name, LATIN_ENDING));

    if (!kinds.has("surname")) {
      if (twins || BORROWED.test(name)) {
        latin.delete(name);
      }
    } else {
      for (const twin of twins ?? []) {
        greek.delete(twin);
      }
    }
  }
}

/** Letters and word parts that mark a Basque or foreign name in the Spanish list. */
const NOT_SPANISH =
  /[kw]|t[xzs]|eche|echa|iturr|mendi|zabal|goi[tc]|goye|egui|uru|ibar|elorr|[aiu]rr[ei]|b[ae]rri|(eta|aga|zu|zarra)$/;

/** Spellings that mark a French name in the Spanish list: "Garreaud", "Jolette". */
const FRENCH_SPELLING = /eau|(ou|au)x$|au(l?t|d)$|(?<!av)iers?$|tte$|elle$|(oi|ai)s$/;

function removeFrench(spanish: NameList): void {
  for (const name of spanish.keys()) {
    if (FRENCH_SPELLING.test(name)) {
      spanish.delete(name);
    }
  }
}

/** Basque surnames are common in Spain, often in Spanish spelling: "Echeverria". */
function removeBasque(spanish: NameList, basque: NameList): void {
  for (const name of spanish.keys()) {
    const inBasque = convertName(name, "basque", "EU");

    // Spelled the same in both, it carries no regional sound and leaves both lists later.
    if (NOT_SPANISH.test(name) || (inBasque !== name && basque.has(inBasque))) {
      spanish.delete(name);
    }
  }
}

/**
 * Reads the CSV files of one group: the starter list and the larger downloaded ones. Each
 * country gets an equal share of the surnames, so the many Polish ones don't drown the rest.
 */
function readLists(id: GroupId): NameList {
  const starter = `${RAW}/${id}.csv`;
  const names: NameList = existsSync(starter)
    ? toNameList(parseCsv(readFileSync(starter, "utf8")), id)
    : new Map<string, Set<Kind>>();
  const byCountry = new Map<string, RawName[]>();

  for (const file of [`wikidata-${id}.csv`, `wiktionary-${id}.csv`]) {
    if (!existsSync(`${RAW}/${file}`)) {
      continue;
    }

    for (const row of parseCsv(readFileSync(`${RAW}/${file}`, "utf8"))) {
      if (soundsForeign(row)) {
        continue;
      }

      const rows = byCountry.get(row.country);

      if (rows) {
        rows.push(row);
      } else {
        byCountry.set(row.country, [row]);
      }
    }
  }

  const share = Math.floor(DATA_CONFIG.maxExtraSurnames / byCountry.size);

  for (const rows of byCountry.values()) {
    const extra = toNameList(rows, id, true);
    const surnames = [...extra].filter(([, kinds]) => !kinds.has("given")).map(([name]) => name);
    const order = shuffle(surnames.sort(), createRng(DATA_CONFIG.holdoutSeed));
    const skip = new Set(order.slice(share));

    for (const [name, kinds] of extra) {
      if (!skip.has(name)) {
        for (const kind of kinds) {
          addName(names, name, kind);
        }
      }
    }
  }

  return names;
}

/**
 * Reads, converts and filters the source lists of every group.
 * Without JMnedict only the Japanese group is incomplete.
 */
export async function loadNames({ jmnedict = true } = {}): Promise<LoadedGroup[]> {
  const lists = new Map(GROUP_IDS.map((id) => [id, readLists(id)]));

  separateClassical(lists.get("latin")!, lists.get("greek")!);
  removeBasque(lists.get("spanish")!, lists.get("basque")!);

  removeFrench(lists.get("spanish")!);

  const loaded: LoadedGroup[] = [];

  for (const id of GROUP_IDS) {
    const all = lists.get(id)!;
    const others = [...lists].filter(([other]) => other !== id).map(([, list]) => list);
    const names = withoutShared(all, others);
    const shared = all.size - names.size;

    if (id === "japanese" && jmnedict) {
      await addJmnedict(names, others);
    }

    const small = names.size < DATA_CONFIG.smallGroupSize;
    const minCount = small ? DATA_CONFIG.minPartCountSmall : DATA_CONFIG.minPartCount;

    loaded.push({
      id,
      names,
      shared,
      options: { minCount, balanceKinds: id === "japanese", twoSyllables: id === "korean" },
    });
  }

  return loaded;
}
