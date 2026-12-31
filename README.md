# Namewright

Namewright makes up fantasy names by blending the sounds of real languages. Choose up to four, set how much of each you want, and get ten names at a time for first names, second names, locations or anything else.

For example, half Luganda and half Slavic can give *Zilikato* or *Luvinka*. Celtic with some Finnish can give *Tormawen* or *Tavirwen*.

It runs entirely in your browser. There are no accounts, and your settings and favorites stay on your device.

## Using it

1. **Choose the mix.** Add up to four language groups and set how strong each one is, from 0 to 1. Only the balance between them matters: sliders at the same height give equal shares. The number above each slider shows its share of the mix.
2. **Set the options** in the table below.
3. **Press "Generate names".** Each press gives a new list.
4. **Keep what you like.** Tap part of a name to keep that part in the next list, copy a name, or star it to save it under Favorites.

| Option | What it does |
| --- | --- |
| Type | First names, second names and locations can get a fitting ending or prefix, such as "Glen". Generic names never get one |
| Length | Short, medium or long: two, three or four parts |
| Sound | Masculine, neutral or feminine endings, for first names only |
| Realism | Three stages: strange, believable or close to real. Lower stages change more letters and allow odder combinations |
| Theme | Light, dark, or auto to follow your system |

Clearing your browser data deletes your favorites. "Copy all" on the Favorites tab gives you a backup.

**Language groups:** Slavic, Norse, Anglo-Saxon, Celtic, Finnish, Latin, Greek, Spanish, French, Basque, Turkish, Arabic, Hebrew, Luganda, Yoruba, Japanese and Korean.

## How it works

1. **Learn.** Lists of real names are respelled in plain letters and cut into parts of two to four letters. For each language, Namewright knows how common each part is at the start, middle and end of a name.
2. **Build.** It joins parts picked at random. The mix decides how likely each language's parts are, so every name draws on the whole mix.
3. **Measure.** It compares each name's letter patterns with every language in the mix, to see how much of each the name really has.
4. **Repair.** It fixes combinations that don't suit the language that stands out most. With Japanese, for example, *kastmori* becomes *kasutomori*.
5. **Choose.** It drops names that ended up too far from your mix, then picks ten that aren't too alike.

With a small share, such as 10%, a language shows up in some names and not in others, because a name has only a few parts. A generated name can also match a real person or place by chance.

## Running it yourself

You need [Node](https://nodejs.org) 22 or newer and [pnpm](https://pnpm.io/installation).

```sh
git clone https://github.com/DmytroStadnik/name-gen.git
cd name-gen
pnpm install
pnpm dev
```

Then open the address it prints. The name data is included, so nothing else is needed.

### Commands

| Command | What it does |
| --- | --- |
| `pnpm dev` | Runs the site locally |
| `pnpm check` | Type-checks, lints, tests and builds |
| `pnpm lint:fix` | Fixes formatting and code style |
| `pnpm names --slavic 60 --japanese 40` | Prints names in the terminal; `--help` lists the options |
| `pnpm eval` | Checks how well the languages can be told apart |
| `pnpm calibrate` | Compares scoring settings |
| `pnpm data:fetch` | Downloads the Wikidata and Wiktionary lists again |
| `pnpm data:build` | Rebuilds the name data from `packages/data/raw/` |

### Hosting

`pnpm build` puts a static site in `apps/web/dist`. It expects to be served from the root of a domain. `render.yaml` has the settings for [Render](https://render.com).

### Rebuilding the name data

`pnpm data:build` also needs JMnedict, a Japanese name dictionary that isn't in the repository. Without it, the build replaces the Japanese data with a much smaller set.

Run this in the project folder first (in Windows PowerShell, type `curl.exe` instead of `curl`):

```sh
curl -fL -o packages/data/raw/JMnedict.xml.gz http://ftp.edrdg.org/pub/Nihongo/JMnedict.xml.gz
```

JMnedict is updated often, so a newer copy can change the Japanese data slightly.

### Where things are

- `apps/web`: the interface
- `packages/core`: generator, scorer and repair
- `packages/data`: source lists, build scripts and generated data
- `docs/DESIGN.md`: the full spec
- `docs/STEPS.md`: the original work plan
- `CLAUDE.md`: instructions for Claude Code, which helped build this

## License

**Code:** [MIT](LICENSE). You can use, change and share it, also commercially, as long as you keep the copyright and license notice.

**Name data:** not covered by the MIT license. The names come from Wikidata, Wiktionary, JMnedict and popular-names-by-country-dataset.

- Data derived from JMnedict or Wiktionary is under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/): credit the sources and share your changes under the same license. This covers the Japanese, Norse, Anglo-Saxon, Celtic, Latin, Greek, Basque, Hebrew and Yoruba data.
- The other data comes from [CC0](https://creativecommons.org/publicdomain/zero/1.0/) sources, which have no conditions.

[SOURCES.md](packages/data/SOURCES.md) lists every source and the files it covers.
