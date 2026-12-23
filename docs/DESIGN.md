# Design

A browser tool that builds fantasy names from 2-4 letter parts, blends four language groups in the proportions the user sets, and repairs combinations that don't fit.

## Scope

- Groups: Slavic, Norse / Germanic (`norse`), Japanese, Arabic
- Name types: character, clan, place, word
- Mix: every name blends the chosen groups; the percentages don't split the list
- Output: Latin letters only, no accents or apostrophes, first letter capitalized
- Left out of version 1: accounts, a server, a parts editor, name meanings, other alphabets

## Controls

| Control | Options | Effect |
| --- | --- | --- |
| Group mix | Linked sliders, always 100% in total | Sets how likely each part is to be picked |
| Name type | Character, clan, place, word | Chooses the endings and prefixes, which are sometimes left out; word uses none |
| Length | Short, medium, long | 2, 3 or 4 parts, counting the ending or prefix |
| Sound | Masculine, neutral, feminine | Favors matching endings; characters only |
| Realism | 0-100 | Sets how often parts are transformed and endings used, and how strict repair and ranking are |
| Lock | Tap a part of a name | Keeps that part and rerolls the others |
| Favorite | Star on a name | Saves it in this browser |

Names change only when the user presses the button, which also picks a new seed. The first list is made on opening the page. Locks can come from different names, one per position. The page shows no measurements such as mix or drift.

The content fits in 800 x 600 pixels without scrolling. Names and favorites share one panel, and only a long list of favorites scrolls inside it. Phones get one column and may scroll a little.

A three-part name can't show a 10% share. Groups below about 20% appear in some names and not in others.

## Generation pipeline

1. Build 60 candidates: pick weighted parts, transform some of them, join them, add an ending or prefix.
2. Score the mix of each and find its strongest group among the chosen ones.
3. Repair with that group's rules, within the edit limit.
4. Score again and drop names that drifted too far.
5. Rank by drift and familiarity (see Realism), remove near-duplicates (edit distance 1) and show the best 10. At most 3 of 10 may share an ending or prefix, unless the list can't be filled otherwise or that part is locked. With locked parts, near-duplicates may fill a short list.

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
4. Compare only the groups in the chosen mix; a single group is compared with all four. Turn the sums into shares: `share(g|t) = exp(k * e(t|g)) / sum over groups of exp(k * e(t|g))`.
5. Average the shares over the name's triples. The result is its measured mix.

`k` sharpens the shares; calibration gave 1.5. Calibrate it on real names so that a typical name scores at least 80% for its own group. Without this, 100% on a slider can't be reached. The targets hold for each pair of groups: 85% of held-back names score highest for their own group, with an average own share of 80%. Among all four groups at once, 80% must score highest. `pnpm calibrate` compares values by cross-validation and never uses the held-back names; `pnpm eval` scores those. Don't score the whole name with one softmax: that measures how sure we are of one group, not how blended the name is.

`drift` is the largest gap between any group's measured and chosen share, in points.

## Repair

Hard rules cover impossible combinations, soft rules untypical ones. Starting set:

| Group | Hard rules | Soft rules |
| --- | --- | --- |
| Slavic | th -> t, w -> v | ae -> a |
| Norse / Germanic | zh -> s, at most 3 consonants in a row | sh -> sk |
| Japanese | Break up consonant clusters with a vowel, l -> r, final consonant only n | v -> b |
| Arabic | p -> b, no cluster at the start | e -> i, o -> u |

- `sh`, `ch`, `zh`, `kh`, `th`, `gh` and `dh` count as one consonant. A `j` after a consonant, as in `bjorn`, doesn't count.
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

These chances run in a straight line between the two ends:

| Realism | Part transformed | Ending or prefix |
| --- | --- | --- |
| 0 | 50% | 30% |
| 100 | 0% | 95% |

**Ranking.** Drift alone barely tells the ranges apart, so ranking also uses familiarity: the average base-10 logarithm of how common a name's triples are in the chosen mix. A name ranks by `drift - weight * familiarity`, lowest first. The weight is -15 in the strange range, which favors unusual names, then 5 and 20.

## Data

Names come from real lists. Only affixes and repair rules are written by hand.

1. Collect at least 500 names per group. `pnpm data:fetch` downloads the larger lists into `raw/`. Use at most 3,000 surnames from them per group.
2. Convert spelling with the table below.
3. Drop names found in more than one group's list, such as Sara or Adam. They carry no regional sound. Always compare all four lists in `raw/`, even when building only some groups, so that Arabic names in the Bosnian data don't count as Slavic. Comparing after conversion catches spelling variants.
4. Cut names at syllable boundaries into parts of 2-4 letters.
5. Count parts per group and position. Drop parts seen fewer than 3 times, or 2 when a group has under 1,000 names.
6. Divide by the group's total for that position, so a longer list doesn't dominate.
7. Count letter triples per group, then write JSON.

JMnedict is far larger than the other lists and includes foreign names. Skip entries with two or more katakana in a row, which are mostly foreign, entries of several words, and names over 10 letters. Given names, surnames and places get equal total weight, so the many places don't dominate. If a remaining JMnedict name matches another group's list, drop it from the Japanese side only, so JMnedict never removes a name from another group.

### Spelling conversion

Apply the country row first, then the general row. The `country` column is in the raw files.

| Applies to | Conversion |
| --- | --- |
| PL | sz -> sh, cz -> ch, rz and z with dot -> zh, ch -> kh, w -> v, l with stroke -> l, j -> y, c before a vowel other than i -> ts |
| CZ, SK | ch -> kh, j -> y, r with caron -> r, c -> ts |
| HR, BA, SI, RS, ME | j -> y, c -> ts, d with stroke -> dzh |
| MK | j -> y, c -> ch, d with stroke -> dzh. The list lost its accents, so its c stands for c with caron |
| BY | j -> y, ch -> kh, u with breve -> v |
| Icelandic | Drop the ending -ur after a consonant (Eymundur -> Eymund) |
| Arabic | Drop the article (Al-Asir -> Asir), French ou -> u |
| Japanese | Write long vowels out: o with macron -> ou, u with macron -> uu |
| Norse | thorn -> th, eth -> d, ae ligature -> ae, o with stroke -> o; drop the Old Norse case ending -r after a consonant (Einarr -> Einar) |
| General | s with caron -> sh, c with caron or acute -> ch, z with caron -> zh, then remove remaining accents, apostrophes and hyphens |

Accented letters such as c with caron must not be hit by the plain `c` rule.

### Affixes

| Group | Clan | Place | Masculine | Feminine |
| --- | --- | --- | --- | --- |
| Slavic | -ski, -enko, -ov, -vich, -chuk | -grad, -pol, -ovo, -itsa, -gora | -mir, -slav, -dan, -bor, -rad | -mila, -ana, -ina, -ena, -ka |
| Norse / Germanic | -son, -sen, -ing, -ung, -gard | -heim, -vik, -dal, -fjord, -borg | -ulf, -ar, -mund, -grim, -bjorn | -dis, -hild, -run, -frid, -ny |
| Japanese | -moto, -mura, -saki, -shita, -naka | -yama, -kawa, -shima, -hama, -saka | -ro, -ta, -ki, -to, -suke | -ko, -mi, -ka, -na, -ne |
| Arabic | al-, Bani, Abu, Ibn, -awi | Dar, Wadi, Bir, Jebel, -iya | -im, -ir, -id, -ud, -an | -a, -iya, -ima, -ina, -ada |

Repair treats a prefix with a space or hyphen as a separate word.

## Credits

A separate page, `apps/web/about.html`, credits the name sources and links to their licenses. JMnedict and Wiktionary require it. The main screen links to it.

## Favorites

Local storage, one key, with a version number:

`{ version: 1, items: [{ id, text, settings, createdAt }] }`

The controls are saved under a second key, `{ version: 1, settings }`, without the locks and the seed.

Wrap every read and write in try/catch. Broken data must never crash the page. Include a copy-all button, because clearing browser data deletes favorites.

## Open questions

- Should a result that matches a real name be hidden or marked?
