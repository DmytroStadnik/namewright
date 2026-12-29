import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Downloads extra names into ../../raw. Run by hand with `pnpm data:fetch`, or name the groups to
 * fetch, as in `pnpm data:fetch latin greek`. The sources change over time, so the saved files
 * are what the build uses.
 */
const RAW = fileURLToPath(new URL("../../raw", import.meta.url));
const HEADERS = { "User-Agent": "name-list-fetch/1.0" };

const KINDS: Record<string, { kind: string; gender: string }> = {
  Q12308941: { kind: "given", gender: "M" },
  Q11879590: { kind: "given", gender: "F" },
  Q101352: { kind: "surname", gender: "" },
};

/** One word in Latin letters. Allows the signs used to write Arabic, as in "Asʻad". */
const LATIN_WORD = /^\p{Script=Latin}[\p{Script=Latin}\p{M}'’`ʻʼʾʿ-]*$/u;

/** One word in Cyrillic, as in "Дем'яненко". */
const CYRILLIC_WORD = /^\p{Script=Cyrillic}[\p{Script=Cyrillic}'’ʼ-]*$/u;

type Language = { id: string; country: string; labels: string[]; types: string[]; word?: RegExp };

const GIVEN = ["Q12308941", "Q11879590"];
const ALL = [...GIVEN, "Q101352"];

const WIKIDATA: Record<string, Language[]> = {
  slavic: [
    { id: "Q809", country: "PL", labels: ["mul", "pl"], types: ALL },
    { id: "Q9056", country: "CZ", labels: ["mul", "cs"], types: ALL },
    { id: "Q9058", country: "SK", labels: ["mul", "sk"], types: ALL },
    // In Cyrillic, because the Latin labels mix several ways of spelling.
    { id: "Q8798", country: "UA", labels: ["uk"], types: ALL, word: CYRILLIC_WORD },
  ],
  norse: [{ id: "Q294", country: "IS", labels: ["mul", "is", "en"], types: GIVEN }],
  arabic: [{ id: "Q13955", country: "AR", labels: ["mul", "en"], types: ALL }],
  finnish: [{ id: "Q1412", country: "FI", labels: ["mul", "fi"], types: ALL }],
  celtic: [
    { id: "Q9309", country: "CY", labels: ["mul", "cy"], types: ALL },
    { id: "Q9142", country: "GA", labels: ["mul", "ga"], types: ALL },
    { id: "Q12107", country: "BR", labels: ["mul", "br"], types: ALL },
    { id: "Q9314", country: "GD", labels: ["mul", "gd"], types: ALL },
  ],
  spanish: [{ id: "Q1321", country: "ES", labels: ["mul", "es"], types: ALL }],
  basque: [{ id: "Q8752", country: "EU", labels: ["mul", "eu"], types: ALL }],
  turkish: [{ id: "Q256", country: "TR", labels: ["mul", "tr"], types: ALL }],
  luganda: [{ id: "Q33368", country: "UG", labels: ["mul", "en", "lg"], types: ALL }],
  yoruba: [{ id: "Q34311", country: "YO", labels: ["mul", "yo", "en"], types: ALL }],
};

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function get(url: string, accept: string): Promise<string> {
  for (let tries = 1; ; tries++) {
    const response = await fetch(url, { headers: { ...HEADERS, Accept: accept } });
    const text = await response.text();

    // The query service can report a timeout inside a normal answer.
    if (response.ok && !text.includes("TimeoutException")) {
      return text;
    }

    if (tries === 4) {
      throw new Error(`${response.status} from ${new URL(url).host}`);
    }

    await wait(tries * 10_000);
  }
}

function save(file: string, rows: Iterable<string>): void {
  const sorted = [...new Set(rows)].sort();

  writeFileSync(`${RAW}/${file}`, ["name,kind,gender,country", ...sorted].join("\n") + "\n");
  console.log(`${file}: ${sorted.length} rows`);
}

async function fetchWikidata(
  { id, country, labels, word = LATIN_WORD }: Language,
  type: string,
): Promise<string[]> {
  const { kind, gender } = KINDS[type]!;
  const query = `SELECT DISTINCT ?label WHERE {
    ?name wdt:P407 wd:${id}. ?name wdt:P31 wd:${type}.
    ?name rdfs:label ?label. FILTER(LANG(?label) IN (${labels.map((l) => `"${l}"`).join(", ")}))
  }`;
  const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`;
  const answer = JSON.parse(await get(url, "application/sparql-results+json")) as {
    results: { bindings: { label: { value: string } }[] };
  };

  return answer.results.bindings.flatMap(({ label }) => {
    const name = label.value.normalize("NFC").trim();

    return word.test(name) ? [`${name},${kind},${gender},${country}`] : [];
  });
}

type Category = { name: string; kind: "given" | "surname"; gender: string };

const GIVEN_NAMES: Category[] = [
  { name: "male given names", kind: "given", gender: "M" },
  { name: "female given names", kind: "given", gender: "F" },
];

const ALL_NAMES: Category[] = [...GIVEN_NAMES, { name: "surnames", kind: "surname", gender: "" }];

/** Family names and bynames are saved as surnames. */
const ROMAN_NAMES: Category[] = ["nomina gentilia", "praenomina", "cognomina"].map((name) => ({
  name,
  kind: "surname",
  gender: "",
}));

type WiktionaryLanguage = { language: string; country: string; categories: Category[] };

const WIKTIONARY: Record<string, WiktionaryLanguage[]> = {
  norse: [{ language: "Old Norse", country: "NON", categories: GIVEN_NAMES }],
  latin: [{ language: "Latin", country: "LA", categories: [...GIVEN_NAMES, ...ROMAN_NAMES] }],
  greek: [{ language: "Ancient Greek", country: "GRC", categories: GIVEN_NAMES }],
  anglosaxon: [
    { language: "Old English", country: "ANG", categories: GIVEN_NAMES },
    { language: "Old High German", country: "GOH", categories: GIVEN_NAMES },
    { language: "Old Saxon", country: "OSX", categories: GIVEN_NAMES },
    { language: "Gothic", country: "GOT", categories: GIVEN_NAMES.slice(0, 1) },
  ],
  celtic: [
    { language: "Welsh", country: "CY", categories: ALL_NAMES },
    { language: "Irish", country: "GA", categories: ALL_NAMES },
    { language: "Old Irish", country: "GA", categories: GIVEN_NAMES },
    { language: "Breton", country: "BR", categories: GIVEN_NAMES },
    { language: "Scottish Gaelic", country: "GD", categories: ALL_NAMES },
  ],
  basque: [{ language: "Basque", country: "EU", categories: ALL_NAMES }],
  yoruba: [{ language: "Yoruba", country: "YO", categories: ALL_NAMES }],
};

/** One word in the script of its language. */
const ONE_WORD = /^[\p{Script=Latin}\p{Script=Greek}\p{Script=Gothic}\p{M}]+$/u;

async function fetchCategory(title: string): Promise<string[]> {
  const titles: string[] = [];
  let next: Record<string, string> = {};

  do {
    const query = new URLSearchParams({
      action: "query", format: "json", list: "categorymembers", cmtype: "page", cmlimit: "500",
      cmtitle: `Category:${title}`, ...next,
    });
    const answer = JSON.parse(
      await get(`https://en.wiktionary.org/w/api.php?${query.toString()}`, "application/json"),
    ) as {
      query: { categorymembers: { title: string }[] };
      continue?: { cmcontinue: string };
    };

    titles.push(...answer.query.categorymembers.map((page) => page.title));
    next = answer.continue ? { cmcontinue: answer.continue.cmcontinue } : {};
    // The site turns away anything faster.
    await wait(6000);
  } while (next.cmcontinue);

  return titles;
}

async function fetchWiktionary(group: string): Promise<string[]> {
  const rows: string[] = [];

  for (const { language, country, categories } of WIKTIONARY[group]!) {
    for (const { name, kind, gender } of categories) {
      for (const title of await fetchCategory(`${language} ${name}`)) {
        // Names known only by reconstruction: "Reconstruction:Gothic/...".
        const word = title.split("/").at(-1)!.normalize("NFC");

        if (ONE_WORD.test(word)) {
          rows.push(`${word},${kind},${gender},${country}`);
        }
      }
    }
  }

  return rows;
}

const known = [...new Set([...Object.keys(WIKIDATA), ...Object.keys(WIKTIONARY)])];
const asked = process.argv.slice(2);
const unknown = asked.filter((group) => !known.includes(group));

if (unknown.length > 0) {
  throw new Error(`Unknown: ${unknown.join(", ")}. Use ${known.join(", ")}`);
}

for (const group of asked.length > 0 ? asked : known) {
  if (WIKIDATA[group]) {
    const rows: string[] = [];

    for (const language of WIKIDATA[group]) {
      // One type at a time, because the service gives up on large answers.
      for (const type of language.types) {
        rows.push(...(await fetchWikidata(language, type)));
        await wait(2000);
      }
    }

    save(`wikidata-${group}.csv`, rows);
  }

  if (WIKTIONARY[group]) {
    save(`wiktionary-${group}.csv`, await fetchWiktionary(group));
  }
}
