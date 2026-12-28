# Design

A browser tool that builds fantasy names from 2-4 letter parts, blends up to four of seven language groups in the proportions the user sets, and repairs combinations that don't fit.

## Scope

- Groups: Slavic (Polish, Czech, Slovak and Ukrainian), Norse (`norse`), Anglo-Saxon with Old High German, Old Saxon and Gothic (`anglosaxon`), Latin, Ancient Greek (`greek`), Arabic, Japanese
- Name types: character, clan, place, word
- Mix: every name blends the chosen groups; the percentages don't split the list
- Output: Latin letters only, no accents or apostrophes, first letter capitalized
- Left out of version 1: accounts, a server, a parts editor, name meanings, other alphabets

## Controls

| Control | Options | Effect |
| --- | --- | --- |
| Group mix | 1-4 groups, added from a menu and removed with a button. Linked sliders, always 100% in total | Sets how likely each part is to be picked |
| Name type | Character, clan, place, word | Chooses the endings and prefixes, which are sometimes left out; word uses none |
| Length | Short, medium, long | 2, 3 or 4 parts, counting the ending or prefix |
| Sound | Masculine, neutral, feminine | Favors matching endings; characters only |
| Realism | 0-100 | Sets how often parts are transformed and endings used, and how strict repair and ranking are |
| Lock | Tap a part of a name | Keeps that part and rerolls the others |
| Favorite | Star on a name | Saves it in this browser |
| Theme | Auto, light, dark | Changes the colors at once; auto follows the system. The credits page uses the same choice |

Names change only when the user presses the button, which also picks a new seed. The first list is made on opening the page. Locks can come from different names, one per position. The page shows no measurements such as mix or drift.

The content fits in 800 x 600 pixels without scrolling. Names and favorites share one panel, and only a long list of favorites scrolls inside it. Phones get one column and may scroll a little.

A three-part name can't show a 10% share. Groups below about 20% appear in some names and not in others. This is also why a mix has at most four groups.

**Look.** Retro desktop windows: dark 2px outlines, square corners, hard offset shadows, colored title bars and folder tabs, in cream, peach, coral and brick red. Everything is drawn in CSS with fonts the system already has. Text on coral is dark, because white on it is hard to read.

## Generation pipeline

1. Build 60 candidates: pick weighted parts, transform some of them, join them, add an ending or prefix.
2. Score the mix of each and find its strongest group among the chosen ones.
3. Repair with that group's rules, within the edit limit.
4. Score again and drop names that drifted too far.
5. Rank by drift and familiarity (see Realism), remove near-duplicates (edit distance 1) and show the best 10. At most 3 of 10 may share an ending and at most 5 the last two letters. At most 2 of 10 may share the first two letters. At most 3 of 10 may have a prefix, each a different one. These limits hold unless the list can't be filled otherwise or that part is locked. With locked parts, near-duplicates may fill a short list.

If fewer than 10 survive, build another batch, up to 5 batches in total, then show what there is.

**Picking.** `weight(part) = sum over groups of mix[group] * part.weights[position][group]`. Weights are kept per position, because typical endings such as "na" rarely open a name.

**Endings and prefixes.** The chance depends on realism; words never get one. Neutral characters get one 30% as often as others, from either set. It counts as a part.

**Transformations.** A picked part can be changed: another vowel (40%), a related consonant such as k/g or r/l (35%), or its letters reversed (25%). Pairs such as `ch` stay together, and a new vowel never doubles the one beside it. Endings, prefixes and locked parts are never transformed. A locked part keeps the form shown.

**Joining.** Merge a doubled letter at a seam. An ending that starts with a vowel replaces the vowel before it (ko + enko -> kenko). Avoid three vowels in a row and the same part twice in a row by picking again, up to 5 tries, then keep the last one.

**Locked parts.** Locks beyond the chosen length are ignored. Each result keeps its original parts beside the repaired text. A locked part goes back in as its original text at the same index, then the whole name is repaired again. Repair may still change letters in it, but prefers edits elsewhere.

## Scoring

Measures the mix a name actually has.

1. Split `^name$` into overlapping letter triples.
2. For each triple `t` and each available group `g`, with smoothing `a` (start at 0.1), group total `N` and vocabulary size `V`:

   `p(t|g) = (count(t,g) + a) / (N(g) + a * V)`

3. Let neighbours help: `e(t|g)` is the sum of `log p(u|g) * 0.25^d` over all triples `u` in the name, where `d` is the distance from `t`. An unclear `iva` leans Slavic when `nov` follows. Stronger settings push blended names towards one group.
4. Compare only the groups in the chosen mix. A single group is compared with each other group in turn, and the result with its closest rival counts, so adding groups doesn't lower the scores. Turn the sums into shares: `share(g|t) = exp(k * e(t|g)) / sum over groups of exp(k * e(t|g))`.
5. Average the shares over the name's triples. The result is its measured mix.

`k` sharpens the shares; calibration gave 1.5. Calibrate it on real names so that a typical name scores at least 80% for its own group. Without this, 100% on a slider can't be reached. The targets hold for each pair of groups: 85% of held-back names score highest for their own group, with an average own share of 80%. Among all seven groups at once, 70% must score highest. `pnpm calibrate` compares values by cross-validation and never uses the held-back names; `pnpm eval` scores those. Don't score the whole name with one softmax: that measures how sure we are of one group, not how blended the name is.

`drift` is the largest gap between any group's measured and chosen share, in points.

## Repair

Hard rules cover impossible combinations, soft rules untypical ones. Starting set:

| Group | Hard rules | Soft rules |
| --- | --- | --- |
| Slavic | th -> t, ph -> f, w -> v | ae -> a |
| Norse | zh -> s, at most 3 consonants in a row | sh -> sk |
| Anglo-Saxon | zh -> s, at most 4 consonants in a row | v -> f |
| Latin | sh and zh -> s, a final z -> s, w -> v | k -> c |
| Greek | sh and zh -> s, v and w -> b, j -> i | A final consonant other than n, r, s or x gets -os |
| Japanese | Break up consonant clusters with a vowel, l -> r, ph -> f, final consonant only n | v -> b |
| Arabic | ph -> f, p -> b, no cluster at the start | e -> i, o -> u |

- `sh`, `ch`, `zh`, `kh`, `th`, `ph`, `gh` and `dh` count as one consonant. A `j` after a consonant, as in `bjorn`, doesn't count.
- Arabic opens a cluster at the start with `i`: `mbarek` -> `mibarek`.
- Japanese allows `n` before a consonant, doubled consonants, `ts`, and a consonant before `y` plus a vowel. Insert `o` after `t` or `d`, otherwise `u`.
- One rule applied at one place is one edit.
- Example: `kastmori` with Japanese strongest -> `kasutomori` (2 edits).

## Realism

| Realism | Rules applied | Maximum edits | Maximum drift |
| --- | --- | --- | --- |
| 0-33, strange | Hard | 1 | 30 |
| 34-66, believable | Hard | 2 | 20 |
| 67-100, close to real | Hard and soft | 3 | 25 |

A name still breaking a hard rule at the edit limit is dropped, except in the strange range. All these limits are first guesses to tune by ear.

A single group has its own drift rule at every realism: a name only has to sound more like its group than like any other (drift up to 50), and drift counts a quarter as much in the ranking. All its parts belong to the group already, and a limit of 20 would reject half or more of the real names.

These chances run in a straight line between the two ends:

| Realism | Part transformed | Ending or prefix |
| --- | --- | --- |
| 0 | 50% | 30% |
| 100 | 0% | 95% |

**Ranking.** Drift alone barely tells the ranges apart, so ranking also uses familiarity: the average base-10 logarithm of how common a name's triples are in the chosen mix. A name ranks by `drift - weight * familiarity`, lowest first. The weight is -15 in the strange range, which favors unusual names, then 5 and 20.

## Data

Names come from real lists. Only affixes and repair rules are written by hand.

1. Collect at least 500 names per group. `pnpm data:fetch` downloads the larger lists into `raw/`. Use at most 3,000 surnames from them per group, split evenly between its countries.
2. Convert spelling with the table below.
3. Drop names found in more than one group's list, such as Sara or Adam. They carry no regional sound. Always compare all the lists in `raw/`, even when building only some groups, so that a borrowed name never counts for the group that borrowed it. Comparing after conversion catches spelling variants.
4. Cut names at syllable boundaries into parts of 2-4 letters.
5. Count parts per group and position. Drop parts seen fewer than 3 times, or 2 when a group has under 1,000 names.
6. Divide by the group's total for that position, so a longer list doesn't dominate.
7. Count letter triples per group, then write JSON.

The Slavic group must not sound Russian. It has no Russian, Belarusian or South Slavic names. Surnames from Ukrainian lists that end in -ов, -ев, -єв or -ін, or their feminine forms, are left out as Russian; native ones end in -ів or -ин. Czech and Slovak surnames in -ov, -ova or -ová are left out too, because they read as Russian once the accent is gone.

JMnedict is far larger than the other lists and includes foreign names. Skip entries with two or more katakana in a row, which are mostly foreign, entries of several words, and names over 10 letters. Given names, surnames and places get equal total weight, so the many places don't dominate. If a remaining JMnedict name matches another group's list, drop it from the Japanese side only, so JMnedict never removes a name from another group.

Many Greek names also have a Latin form, such as Hippolytus. Latin given names leave the list if the Greek list has the same name with a Greek ending, or if they contain y, z, ph, th, ch or rh, which Latin used for borrowed words. Roman family names and bynames, such as Claudius, stay in Latin and leave the Greek list.

### Spelling conversion

Apply the country row first, then the general row. The `country` column is in the raw files.

| Applies to | Conversion |
| --- | --- |
| PL | sz -> sh, cz -> ch, rz and z with dot -> zh, ch -> kh, w -> v, l with stroke -> l, j -> y, c before a vowel other than i -> ts |
| CZ, SK | ch -> kh, j -> y, r with caron -> r, c -> ts |
| UA | Cyrillic -> Latin as Ukrainian sounds: г -> h, ґ -> g, и and й -> y, і -> i, ї -> yi, є -> ye, х -> kh, ц -> ts, щ -> shch. ий -> y (Зеленський -> zelensky), зг -> zg, and the soft sign is dropped |
| Icelandic | Drop the ending -ur after a consonant (Eymundur -> Eymund) |
| Arabic | Drop the article (Al-Asir -> Asir), French ou -> u |
| Japanese | Write long vowels out: o with macron -> ou, u with macron -> uu |
| Norse | thorn -> th, eth -> d, ae ligature -> ae, o with stroke -> o; drop the Old Norse case ending -r after a consonant (Einarr -> Einar) |
| Anglo-Saxon | thorn and eth -> th, ae ligature -> ae, oe ligature -> oe, wynn -> w |
| Gothic | Gothic letters -> Latin ones, ei -> i, gg -> ng |
| Latin | ae ligature -> ae, j -> i |
| Greek | Greek letters -> Latin ones: eta -> e, theta -> th, xi -> x, phi -> ph, chi -> ch, psi -> ps, omega -> o. Upsilon -> y, or u after a vowel. Gamma before another g, k, x or ch -> n. Rough breathing -> h |
| General | s with caron -> sh, c with caron or acute -> ch, z with caron -> zh, then remove remaining accents, apostrophes and hyphens |

Accented letters such as c with caron must not be hit by the plain `c` rule.

### Affixes

| Group | Clan | Place | Masculine | Feminine |
| --- | --- | --- | --- | --- |
| Slavic | -ski, -enko, -chuk, -vich, -ko, -uk, -ak, -ek, -ik, -chak | -hrad, -pil, -iv, -itsa, -itse, -hora, -ava, -ovets, -brod, -nik | -mir, -slav, -dan, -bor, -rad | -mila, -slava, -ana, -yna, -ka |
| Norse | -son, -sen, -ing, -ung, -gard, -dottir, -berg, -lund, -strom, -kvist | -heim, -vik, -dal, -fjord, -borg, -nes, -stad, -by, -holm, -ey | -ulf, -ar, -mund, -grim, -bjorn | -dis, -hild, -run, -frid, -ny |
| Anglo-Saxon | -ing, -ling, -ingas, -kin, -wara, -sunu, -mann, -cynn, -folc, -theod | -ham, -ton, -burg, -ford, -wick, -ley, -worth, -stead, -bury, -mere | -wulf, -ric, -red, -wine, -bald | -gifu, -burg, -thryth, -flaed, -wen |
| Latin | -ius, -anus, -inus, -illus, Gens, -eius, -idius, -ienus, -onius, -ilius | -um, -ia, -ium, Castra, Portus, -etum, -entia, -ona, Aquae, Forum | -us, -ius, -o, -ax, -or | -a, -ia, -illa, -ina, -ula |
| Greek | -ides, -ades, -idai, -adai, -eios, -iades, -ondas, -akes, -ikos, -aios | -polis, -os, -eia, -ia, -ene, -ion, -assos, -inthos, -ai, -issa | -os, -es, -on, -as, -eus | -e, -is, -eia, -ia, -ippe |
| Japanese | -moto, -mura, -saki, -shita, -naka, -da, -gawa, -hara, -guchi, -zawa | -yama, -kawa, -shima, -hama, -saka, -oka, -ura, -zaki, -tani, -hashi | -ro, -ta, -ki, -to, -suke | -ko, -mi, -ka, -na, -ne |
| Arabic | al-, Bani, Abu, Ibn, -awi, -ani, -imi, -iri, -ari, -aidi | Dar, Wadi, Bir, Jebel, -iya, -ah, -ain, -at, Ras, Qasr | -im, -ir, -id, -ud, -an | -a, -iya, -ima, -ina, -ada |

Repair treats a prefix with a space or hyphen as a separate word.

## Credits

A separate page, `apps/web/about.html`, credits the name sources and links to their licenses. JMnedict and Wiktionary require it. The main screen links to it.

## Favorites

Local storage, one key, with a version number:

`{ version: 1, items: [{ id, text, settings, createdAt }] }`

The controls are saved under a second key, `{ version: 1, settings }`, without the locks and the seed. The theme has a third key, `{ version: 1, theme }`. `public/theme.js` reads it before the page is drawn, so the wrong theme never flashes.

Wrap every read and write in try/catch. Broken data must never crash the page. Include a copy-all button, because clearing browser data deletes favorites.

## Open questions

- Should a result that matches a real name be hidden or marked?
