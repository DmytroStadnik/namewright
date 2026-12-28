# Fantasy name generator

Builds fantasy names from short parts. Each name blends up to four language groups in the proportions you set, and combinations that don't fit are repaired.

Groups: Slavic, Norse, Anglo-Saxon, Celtic, Finnish, Latin, Greek, Spanish, Basque, Turkish, Arabic, Luganda, Yoruba and Japanese.

It runs entirely in the browser, with no server or accounts.

## Start

You need Node 22 or newer and pnpm.

```sh
pnpm install
pnpm dev
```

The name data is already in the repository, so nothing else is needed to run the site.

## Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs the site locally |
| `pnpm check` | Type-checks, tests and builds |
| `pnpm names --slavic 60 --japanese 40` | Prints names in the terminal; `--help` lists the options |
| `pnpm eval` | Scores the held-back names, to check that the groups can be told apart |
| `pnpm calibrate` | Compares scoring settings |
| `pnpm data:fetch` | Downloads the Wikidata and Wiktionary lists again |
| `pnpm data:build` | Rebuilds the name data from `packages/data/raw/` |

## Rebuilding the name data

`pnpm data:build` also needs JMnedict, a Japanese name dictionary that is too large for the repository. Without it, the build replaces the Japanese data with a much smaller set.

Run this in the project folder first (in Windows PowerShell, type `curl.exe` instead of `curl`):

```sh
curl -fL -o packages/data/raw/JMnedict.xml.gz http://ftp.edrdg.org/pub/Nihongo/JMnedict.xml.gz
```

JMnedict is updated often, so a newer copy can change the Japanese data slightly.

## Where things are

- `apps/web`: the interface
- `packages/core`: generator, scorer and repair
- `packages/data`: source lists, build scripts and generated data
- `docs/DESIGN.md`: the full spec
- `docs/STEPS.md`: the work plan; all seven steps are done
- `CLAUDE.md`: the rules Claude Code follows

## Sources

The names come from Wikidata, Wiktionary, JMnedict and popular-names-by-country-dataset. `packages/data/SOURCES.md` lists them with their licenses. Data derived from JMnedict and Wiktionary is under CC BY-SA 4.0.
