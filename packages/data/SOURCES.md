# Name sources

Checked on 23 December 2026.

## Included in `raw/`

`slavic.csv`, `japanese.csv`, `arabic.csv` and `norse.csv` are filtered from [popular-names-by-country-dataset](https://github.com/sigpwned/popular-names-by-country-dataset) (CC0, no conditions).

| File | Unique names | Enough? |
| --- | --- | --- |
| slavic.csv | 484 | For a prototype |
| japanese.csv | 146 | Yes, with JMnedict |
| arabic.csv | 165, first names only | No |
| norse.csv | 131, modern Nordic | No |

## To add

| Source | Use for | License | How |
| --- | --- | --- | --- |
| [JMnedict](https://www.edrdg.org/enamdict/enamdict_doc.html) | Japanese | CC BY-SA 4.0 | Download `JMnedict.xml.gz` from that page into `raw/` before step 1 |
| [Wikidata](https://query.wikidata.org) | Slavic, Arabic | CC0 | Run the count below first |
| [Wiktionary, Old Norse](https://en.wiktionary.org/wiki/Category:Old_Norse_given_names) | Norse, 160 names | CC BY-SA, confirm | Export the category |
| [Icelandic name register](https://www.veldunafn.is/en/mannanofn) | Norse, about 5,000 names | Reuse terms not found | Check terms first |
| [GeoNames](https://www.geonames.org/export/) | Places | CC BY 4.0 | Files per country |

Do not use `philipperemy/name-dataset`: its data comes from a Facebook leak.

## Obligations if the site is public

- Credit EDRDG (JMnedict) and GeoNames on an About page, with links to their licenses.
- Data derived from JMnedict must stay under CC BY-SA 4.0. This covers `generated/japanese.json` and `generated/holdout/japanese.json`, which are kept as their own files.

## Wikidata count (not tested)

Names with no language set are not counted, so real totals may be higher.

```sparql
SELECT ?langLabel (COUNT(DISTINCT ?n) AS ?names) WHERE {
  VALUES ?type { wd:Q202444 wd:Q12308941 wd:Q11879590 wd:Q101352 }
  ?n wdt:P31 ?type; wdt:P407 ?lang.
  SERVICE wikibase:label { bd:serviceParam wikibase:language "en". }
}
GROUP BY ?langLabel ORDER BY DESC(?names)
```
