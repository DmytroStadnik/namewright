import { DATA_CONFIG, type GroupId } from "@namegen/core";
import { convertName } from "./convert";

export type Kind = "given" | "surname" | "place";
export type RawName = { name: string; kind: Kind; country: string };

/** Converted names, each with the kinds it was listed under. */
export type NameList = Map<string, Set<Kind>>;

export function parseCsv(text: string): RawName[] {
  const [, ...rows] = text.trim().split(/\r?\n/);

  return rows.map((row) => {
    const [name, kind, , country] = row.split(",");

    if (!name || !country || (kind !== "given" && kind !== "surname" && kind !== "place")) {
      throw new Error(`Unexpected row: ${row}`);
    }

    return { name, kind, country };
  });
}

const RUSSIAN_ENDINGS: Record<string, RegExp> = {
  // Russian surnames in Ukrainian spelling. Native ones end in "ів" and "ин" instead.
  UA: /([оеє]ва?|[ії]на?)$/,
  // The feminine form, as in "Marešová". Without its accent it reads as Russian.
  CZ: /ov[aá]?$/,
  SK: /ov[aá]?$/,
};

/** Surnames that would make the Slavic group sound Russian. */
export function soundsRussian({ name, kind, country }: RawName): boolean {
  return kind === "surname" && (RUSSIAN_ENDINGS[country]?.test(name.normalize("NFC").toLowerCase()) ?? false);
}

export function addName(list: NameList, text: string, kind: Kind): void {
  const kinds = list.get(text);

  if (kinds) {
    kinds.add(kind);
  } else {
    list.set(text, new Set([kind]));
  }
}

/** Names that don't convert to a-z are an error, or left out if `lenient`. */
export function toNameList(names: Iterable<RawName>, group: GroupId, lenient = false): NameList {
  const list: NameList = new Map();

  for (const { name, kind, country } of names) {
    const text = convertName(name, group, country);

    if (!/^[a-z]+$/.test(text) || (lenient && text.length < DATA_CONFIG.minPartLength)) {
      if (lenient) {
        continue;
      }

      throw new Error(`"${name}" converts to "${text}", not a-z`);
    }

    addName(list, text, kind);
  }

  return list;
}

/** Removes names that another group's list has too. */
export function withoutShared(list: NameList, others: Iterable<NameList>): NameList {
  const rest = [...others];

  return new Map([...list].filter(([name]) => !rest.some((other) => other.has(name))));
}
