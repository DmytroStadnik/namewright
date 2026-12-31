# Name sources

Checked on 23 December 2026, and the Slavic lists on 28 December 2026. Hebrew and Korean on 29 December 2026, and French on 31 December 2026.

## Included in `raw/`

`slavic.csv`, `japanese.csv`, `arabic.csv` and `norse.csv` are filtered from [popular-names-by-country-dataset](https://github.com/sigpwned/popular-names-by-country-dataset) (CC0, no conditions).

| File | Unique names |
| --- | --- |
| slavic.csv | 149, Polish, Czech, Slovak and Ukrainian only |
| japanese.csv | 146 |
| arabic.csv | 165, first names only |
| norse.csv | 131, modern Nordic |

These were downloaded with `pnpm data:fetch` on 23 December 2026, and the Ukrainian names and the lists from Finnish down on 28 December 2026, and the Hebrew and Korean ones on 29 December 2026, and the French ones on 31 December 2026:

| File | Source | License | Rows |
| --- | --- | --- | --- |
| wikidata-slavic.csv | [Wikidata](https://query.wikidata.org): Polish, Czech, Slovak and Ukrainian names | CC0 | 17,664 |
| wikidata-norse.csv | Wikidata: Icelandic given names | CC0 | 3,012 |
| wikidata-arabic.csv | Wikidata: Arabic names | CC0 | 2,381 |
| wiktionary-norse.csv | [Wiktionary, Old Norse given names](https://en.wiktionary.org/wiki/Category:Old_Norse_given_names) | CC BY-SA 4.0 | 155 |
| wiktionary-latin.csv | Wiktionary: Latin given names, praenomina, nomina gentilia and cognomina | CC BY-SA 4.0 | 1,821 |
| wiktionary-greek.csv | Wiktionary: Ancient Greek given names | CC BY-SA 4.0 | 1,074 |
| wiktionary-anglosaxon.csv | Wiktionary: Old English, Old High German, Old Saxon and Gothic given names | CC BY-SA 4.0 | 1,645 |
| wikidata-finnish.csv | Wikidata: Finnish names | CC0 | 1,836 |
| wikidata-celtic.csv | Wikidata: Welsh, Irish, Breton and Scottish Gaelic names | CC0 | 631 |
| wiktionary-celtic.csv | Wiktionary: Welsh, Irish, Old Irish, Breton and Scottish Gaelic names | CC BY-SA 4.0 | 921 |
| wikidata-spanish.csv | Wikidata: Spanish names | CC0 | 6,961 |
| wikidata-basque.csv | Wikidata: Basque names | CC0 | 1,084 |
| wiktionary-basque.csv | Wiktionary: Basque names | CC BY-SA 4.0 | 336 |
| wikidata-turkish.csv | Wikidata: Turkish names | CC0 | 6,185 |
| wikidata-luganda.csv | Wikidata: Luganda surnames | CC0 | 1,056 |
| wikidata-yoruba.csv | Wikidata: Yoruba names | CC0 | 362 |
| wiktionary-yoruba.csv | Wiktionary: Yoruba names | CC BY-SA 4.0 | 402 |
| wikidata-hebrew.csv | Wikidata: Hebrew names, and kibbutzim, moshavim and other small places in Israel | CC0 | 983 |
| wiktionary-hebrew.csv | Wiktionary: Hebrew names, in the Latin spelling given in each entry | CC BY-SA 4.0 | 513 |
| wikidata-french.csv | Wikidata: French names, without compounds | CC0 | 6,296 |
| wikidata-korean.csv | Wikidata: Korean names, in Hangul | CC0 | 5,038 |

## Not in the repository

| Source | Use for | License | How |
| --- | --- | --- | --- |
| [JMnedict](https://www.edrdg.org/enamdict/enamdict_doc.html) | Japanese | CC BY-SA 4.0 | Download `JMnedict.xml.gz` from that page into `raw/` |

## Considered, not used

| Source | Why not |
| --- | --- |
| [Icelandic name register](https://www.veldunafn.is/en/mannanofn) | Reuse terms not found; Wikidata has enough |
| [GeoNames](https://www.geonames.org/export/) (CC BY 4.0) | Not needed so far; could improve place names |

Do not use `philipperemy/name-dataset`: its data comes from a Facebook leak.

## Obligations if the site is public

- Credit EDRDG (JMnedict) and Wiktionary on a credits page, with links to their licenses. This is `apps/web/credits.html`; update it when a source changes.
- Data derived from JMnedict must stay under CC BY-SA 4.0. This covers `generated/japanese.json` and `generated/holdout/japanese.json`, which are kept as their own files.
- The same goes for data derived from Wiktionary: every `raw/wiktionary-*.csv` file, and `norse.json`, `anglosaxon.json`, `latin.json`, `greek.json`, `celtic.json`, `basque.json`, `hebrew.json` and `yoruba.json` in `generated/` and `generated/holdout/`.
