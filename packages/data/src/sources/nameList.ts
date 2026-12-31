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

const EUROPEAN_SURNAMES =
  /(man|berg|feld|baum|te[iy]n|boim|blum|(?<!t)(son|o[vf])|sk[iy]|shvili|vi(ch|tz|ts)|[fp]?shitz|[bdkr]k?in|go?lin|kel|landau|gros|gotfrid|gilbert|lauber|petrosyan|rozental|sanders|sprinzak|trumpeldor|korfu|kalonimus|a[yi]zenkot|ra[pf]+oport|jugend|hilf|grad|singer|pirie|farkash|raichel|pevsner|hirsh|kushnir|marg[uo]lie?s)$/;

/** German, Dutch, Breton, Basque, Italian, Spanish and Slavic surnames in the French list. */
const NOT_FRENCH =
  /[kw]|sch|aa|oo|uu|hh|^van|uy[gst]|etche|garay|berry$|mann|berg|bach|heim|stein|feld|tz$|nn$|ff$|ing(er)?$|[eo]c$|uen$|(?<!pr)ez$|ev$|sky$|vi(ch|c)$|[^aeiouy]i$|[ao]$/;

const FOREIGN_SURNAMES: Record<string, RegExp> = {
  // Russian surnames in Ukrainian spelling. Native ones end in "ів" and "ин" instead.
  UA: /([оеє]ва?|[ії]на?)$/,
  // The feminine form, as in "Marešová". Without its accent it reads as Russian.
  CZ: /ov[aá]?$/,
  SK: /ov[aá]?$/,
  // Yiddish, Slavic and Georgian surnames, which many Israelis have: "Goldberg".
  FR: NOT_FRENCH,
  IL: EUROPEAN_SURNAMES,
  HE: EUROPEAN_SURNAMES,
};

/** Such as those that would make the Slavic group sound Russian, or the Hebrew one European. */
export function soundsForeign({ name, kind, country }: RawName): boolean {
  // Without the mark for stress, as in "Bérman".
  const text = name.normalize("NFD").replace(/\u0301/g, "").normalize("NFC").toLowerCase();

  return kind === "surname" && (FOREIGN_SURNAMES[country]?.test(text) ?? false);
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
