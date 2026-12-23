import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

/**
 * Downloads extra names into ../raw. Run by hand with `pnpm data:fetch`: the sources change
 * over time, so the saved files are what the build uses.
 */
const RAW = fileURLToPath(new URL("../raw", import.meta.url));
const HEADERS = { "User-Agent": "name-list-fetch/1.0" };

const KINDS: Record<string, { kind: string; gender: string }> = {
  Q12308941: { kind: "given", gender: "M" },
  Q11879590: { kind: "given", gender: "F" },
  Q101352: { kind: "surname", gender: "" },
};

/** One word in Latin letters. Allows the signs used to write Arabic, as in "Asʻad". */
const LATIN_WORD = /^\p{Script=Latin}[\p{Script=Latin}\p{M}'’`ʻʼʾʿ-]*$/u;

type Language = { id: string; country: string; labels: string[]; types: string[] };

const GIVEN = ["Q12308941", "Q11879590"];
const ALL = [...GIVEN, "Q101352"];

const WIKIDATA: Record<string, Language[]> = {
  slavic: [
    { id: "Q809", country: "PL", labels: ["mul", "pl"], types: ALL },
    { id: "Q9056", country: "CZ", labels: ["mul", "cs"], types: ALL },
    { id: "Q9058", country: "SK", labels: ["mul", "sk"], types: ALL },
    { id: "Q6654", country: "HR", labels: ["mul", "hr"], types: ALL },
    { id: "Q9063", country: "SI", labels: ["mul", "sl"], types: ALL },
  ],
  norse: [{ id: "Q294", country: "IS", labels: ["mul", "is", "en"], types: GIVEN }],
  arabic: [{ id: "Q13955", country: "AR", labels: ["mul", "en"], types: ALL }],
};

const wait = (ms: number) => new Promise((done) => setTimeout(done, ms));

async function get(url: string, accept: string): Promise<string> {
  for (let tries = 1; ; tries++) {
    const response = await fetch(url, { headers: { ...HEADERS, Accept: accept } });
    const text = await response.text();
    // The query service can report a timeout inside a normal answer.
    if (response.ok && !text.includes("TimeoutException")) return text;
    if (tries === 4) throw new Error(`${response.status} from ${new URL(url).host}`);
    await wait(tries * 10_000);
  }
}

function save(file: string, rows: Iterable<string>): void {
  const sorted = [...new Set(rows)].sort();
  writeFileSync(`${RAW}/${file}`, ["name,kind,gender,country", ...sorted].join("\n") + "\n");
  console.log(`${file}: ${sorted.length} rows`);
}

async function fetchWikidata({ id, country, labels, types }: Language): Promise<string[]> {
  const query = `SELECT DISTINCT ?type ?label WHERE {
    ?name wdt:P407 wd:${id}. ?name wdt:P31 ?type.
    FILTER(?type IN (${types.map((t) => `wd:${t}`).join(", ")}))
    ?name rdfs:label ?label. FILTER(LANG(?label) IN (${labels.map((l) => `"${l}"`).join(", ")}))
  }`;
  const url = `https://query.wikidata.org/sparql?query=${encodeURIComponent(query)}`;
  const answer = JSON.parse(await get(url, "application/sparql-results+json")) as {
    results: { bindings: { type: { value: string }; label: { value: string } }[] };
  };
  return answer.results.bindings.flatMap(({ type, label }) => {
    const { kind, gender } = KINDS[type.value.split("/").at(-1)!]!;
    const name = label.value.normalize("NFC").trim();
    return LATIN_WORD.test(name) ? [`${name},${kind},${gender},${country}`] : [];
  });
}

async function fetchOldNorse(): Promise<string[]> {
  const rows: string[] = [];
  for (const [category, gender] of [["male", "M"], ["female", "F"]]) {
    const query = new URLSearchParams({
      action: "query", format: "json", list: "categorymembers", cmtype: "page", cmlimit: "500",
      cmtitle: `Category:Old Norse ${category} given names`,
    });
    const answer = JSON.parse(
      await get(`https://en.wiktionary.org/w/api.php?${query}`, "application/json"),
    ) as { query: { categorymembers: { title: string }[] } };
    for (const { title } of answer.query.categorymembers) {
      if (LATIN_WORD.test(title)) rows.push(`${title.normalize("NFC")},given,${gender},NON`);
    }
  }
  return rows;
}

for (const [group, languages] of Object.entries(WIKIDATA)) {
  const rows: string[] = [];
  for (const language of languages) {
    rows.push(...(await fetchWikidata(language)));
    await wait(2000);
  }
  save(`wikidata-${group}.csv`, rows);
}
save("wiktionary-norse.csv", await fetchOldNorse());
