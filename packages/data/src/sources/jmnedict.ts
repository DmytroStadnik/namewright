import { createReadStream, existsSync } from "node:fs";
import { createInterface } from "node:readline";
import { createGunzip } from "node:zlib";
import type { Kind, RawName } from "./nameList";

const KINDS: Record<string, Kind> = {
  given: "given",
  fem: "given",
  masc: "given",
  surname: "surname",
  place: "place",
};

/** Two or more katakana in a row mark a foreign word. A single one, as in 井ノ上, doesn't. */
const KATAKANA_RUN = /[\u30a1-\u30fa\u30fc]{2,}/;
const SINGLE_WORD = /^[A-Za-zĀāĒēĪīŌōŪū']+$/;

/** Reads the names out of one <entry> element. */
export function parseEntry(xml: string): RawName[] {
  const written = [...xml.matchAll(/<[kr]eb>(.*?)<\/[kr]eb>/g)].map((m) => m[1]!);

  if (written.some((w) => KATAKANA_RUN.test(w))) {
    return [];
  }

  const names: RawName[] = [];

  for (const [, trans] of xml.matchAll(/<trans>(.*?)<\/trans>/gs)) {
    const kinds = new Set(
      [...trans!.matchAll(/<name_type>&(\w+);/g)].flatMap((m) => KINDS[m[1]!] ?? []),
    );

    for (const [, name] of trans!.matchAll(/<trans_det>(.*?)<\/trans_det>/g)) {
      if (!SINGLE_WORD.test(name!)) {
        continue;
      }

      for (const kind of kinds) {
        names.push({ name: name!, kind, country: "JP" });
      }
    }
  }

  return names;
}

/** Streams the dictionary, because it is far too large to load whole. */
export async function* readJmnedict(path: string): AsyncGenerator<RawName> {
  const file = createReadStream(path);
  const input = path.endsWith(".gz") ? file.pipe(createGunzip()) : file;
  let entry = "";

  for await (const line of createInterface({ input, crlfDelay: Infinity })) {
    if (line.startsWith("<entry>")) {
      entry = "";
    }

    entry += line;

    if (line.startsWith("</entry>")) {
      yield* parseEntry(entry);
    }
  }
}

export function findJmnedict(rawDir: string): string | undefined {
  return [`${rawDir}/JMnedict.xml`, `${rawDir}/JMnedict.xml.gz`].find((path) => existsSync(path));
}
