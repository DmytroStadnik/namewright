# Design

A browser tool that builds fantasy names from 2-4 letter parts, blends up to four of seventeen language groups in the proportions the user sets, and repairs combinations that don't fit.

## Scope

- Groups: Slavic (Polish, Czech, Slovak and Ukrainian), Norse (`norse`), Anglo-Saxon with Old High German, Old Saxon and Gothic (`anglosaxon`), Celtic (Welsh, Irish, Breton and Scottish Gaelic), Finnish, Latin, Ancient Greek (`greek`), Spanish, French, Basque, Turkish, Arabic, Hebrew, Luganda, Yoruba, Japanese, Korean
- Name types: first name, second name, location, generic. The code and the `--type` option call them character, clan, place and word, and so does the rest of this document
- Mix: every name blends the chosen groups; the percentages don't split the list
- Output: Latin letters only, no accents or apostrophes, first letter capitalized
- Left out of version 1: accounts, a server, a parts editor, name meanings, other alphabets

## Controls

| Control | Options | Effect |
| --- | --- | --- |
| Group mix | 1-4 groups, added from a menu and removed with a button. Each has its own slider from 0 to 1, and moving one leaves the others alone | Sets how likely each part is to be picked |
| Name type | First name, second name, location, generic | Chooses the endings and prefixes, which are sometimes left out; generic uses none |
| Length | Short, medium, long | 2, 3 or 4 parts, counting the ending or prefix |
| Sound | Masculine, neutral, feminine | Favors matching endings; first names only |
| Realism | Strange, believable or close to real: 10, 50 or 90 on the 0-100 scale. A saved value moves to the stop of its range | Sets how often parts are transformed and endings used, and how strict repair and ranking are |
| Lock | Tap a part of a name | Keeps that part and rerolls the others |
| Favorite | Star on a name | Saves it in this browser |
| Theme | Auto, light, dark, shown as icons with tooltips | Changes the colors at once; auto follows the system. The about and credits pages use the same choice |

Names change only when the user presses the button, which also picks a new seed. The first list is made on opening the page. Locks can come from different names, one per position. The page shows no measurements such as mix or drift.

The content fits in 800 x 600 pixels without scrolling. Names and favorites share one panel, and only a long list of favorites scrolls inside it. Up to 600 pixels wide, the page has one column and may scroll, and the links and the theme choice fold into a menu that opens below the title and pushes the page down.

A group's share is its slider divided by the sum of all sliders, worked out when names are generated: four sliders at 1 give 25% each. With all of them at 0, the groups also share equally. The number above each slider is this share, so it changes when another slider moves, but the sliders themselves don't. A new group starts at 0.5.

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

`k` sharpens the shares; calibration gave 1.5. Calibrate it on real names so that a typical name scores at least 71% for its own group. Without this, a name can't reach a 100% share. The targets hold for each pair of groups: 81% of held-back names score highest for their own group, with an average own share of 71%. Among all seventeen groups at once, 47% must score highest. With seven groups these three were 85%, 80% and 70%; close pairs such as Latin and Spanish, French and Spanish, or Hebrew and Arabic, can't reach that. `pnpm calibrate` compares values by cross-validation and never uses the held-back names; `pnpm eval` scores those. Don't score the whole name with one softmax: that measures how sure we are of one group, not how blended the name is.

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
| Celtic | sh and zh -> s, ph -> f, at most 4 consonants in a row | z -> s, k -> c |
| Finnish | sh and zh -> s, w -> v, a final consonant other than n, s, t, r or l gets -i | b -> p, g -> k, f -> v |
| Spanish | sh -> ch, th and zh -> t, ph -> f, w -> v, s and a consonant at the start get e- | k -> c, or qu before e and i |
| French | sh -> ch, zh -> j, kh -> c, w -> v | k -> c, or qu before e, i and y |
| Basque | ph -> f, th -> t, sh and zh -> x, ch -> tx, v and w -> b | c -> k, r at the start -> err |
| Turkish | th -> t, ph -> f, zh -> j, w -> v, no cluster at the start | A final b -> p, a final d -> t |
| Hebrew | ph -> f, th -> t, zh -> z, w -> v, at most 3 consonants in a row | kh -> ch, ts -> tz, c -> k, j -> y |
| Korean | f -> p, v -> b, z -> j, sh -> s, other pairs with h lose it, x -> ks, r -> l before a consonant or at the end, l -> r at the start, a final g, d or b -> k, t or p, break up clusters with eu | |
| Luganda | sh and zh -> s, th -> t, ph -> f, break up clusters with u, a final consonant gets -a | |
| Yoruba | ch and zh -> sh, th -> t, ph -> f, break up clusters with i, a final consonant other than n gets -i | v -> f, z -> s |

- `sh`, `ch`, `zh`, `kh`, `th`, `ph`, `gh` and `dh` count as one consonant. A `j` after a consonant, as in `bjorn`, doesn't count.
- Arabic and Turkish open a cluster at the start with `i`: `mbarek` -> `mibarek`.
- Korean allows k, n, t, l, m, p and ng before a consonant, doubled consonants, and w or y after one. A final ch, h, j or s gets -i.
- Luganda allows double consonants, m or n before a consonant, and w or y after one. Yoruba allows `gb`, and m or n before a consonant.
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

1. Collect at least 500 names per group. Yoruba has 481, the most its sources give. `pnpm data:fetch` downloads the larger lists into `raw/`. Use at most 3,000 surnames from them per group, split evenly between its countries.
2. Convert spelling with the table below.
3. Drop names found in more than one group's list, such as Sara or Adam. They carry no regional sound. Always compare all the lists in `raw/`, even when building only some groups, so that a borrowed name never counts for the group that borrowed it. Comparing after conversion catches spelling variants.
4. Cut names at syllable boundaries into parts of 2-4 letters.
5. Count parts per group and position. Drop parts seen fewer than 3 times, or 2 when a group has under 1,000 names.
6. Divide by the group's total for that position, so a longer list doesn't dominate.
7. Count letter triples per group, then write JSON.

The Slavic group must not sound Russian. It has no Russian, Belarusian or South Slavic names. Surnames from Ukrainian lists that end in -ов, -ев, -єв or -ін, or their feminine forms, are left out as Russian; native ones end in -ів or -ин. Czech and Slovak surnames in -ov, -ova or -ová are left out too, because they read as Russian once the accent is gone.

Many Israelis have Yiddish, Slavic or Georgian surnames, such as Goldberg. They leave the Hebrew list, found by their endings and a short list. Hebrew writing omits most vowels, so the names come from their Latin spellings in Wikidata and in the entries of Wiktionary. The list also has the names of kibbutzim, moshavim and other small places in Israel.

Nearly all Korean given names have two syllables, so no part would ever stand in the middle. Each part therefore also counts as a middle one.

Spanish surnames of Basque origin leave the Spanish list: those that match a Basque name once spelled the Basque way, and those with typical Basque word parts such as "iturr" or "mendi".

French names keep their silent letters, as in Moreau, because that is what makes them look French. Compounds such as Jean-Pierre are left out, and so are German, Dutch, Breton, Basque, Italian and Slavic surnames, found by their spelling. Names with a French spelling, such as Garreaud, leave the Spanish list.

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
| Irish, Scottish Gaelic | bh and mh -> v, dh -> d, gh -> g, sh -> h, ph -> f, fh dropped |
| Welsh | w without a vowel beside it -> u |
| Celtic | Mc at the start -> mac, Breton c'h -> ch |
| Finnish | Accents removed, a with ring -> o |
| Spanish | n with tilde -> ny |
| French | oe ligature -> oe, c with cedilla -> s |
| Basque | Spanish spelling -> Basque: ch -> tx, v -> b, qu -> k, gu before e or i -> g, c -> k, or z before e and i, c with cedilla -> z |
| Turkish | s with cedilla -> sh, c with cedilla -> ch, c -> j, dotless i -> i |
| Hebrew | kh -> ch, ts -> tz, j -> y, ph -> f, th -> t, w -> v, c and q -> k; doubled consonants become single, and a final h after a is dropped |
| Korean | Hangul -> Latin letters by the official spelling, except eo -> u after a consonant with y, after ch and before ng (Jeong -> Jung, Hyeon -> Hyun), and hui -> hi. Many syllables would be longer than 4 letters otherwise |
| Yoruba | s with a dot or line below -> sh, tone marks and other dots removed |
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
| Celtic | Mac, Ap, Ui, Clan, -agan, -igan, -ennan, -ellan, -och, -ach | Caer, Dun, Loch, Glen, Inis, Llan, -more, -wyn, -gorm, -dare | -an, -wyn, -or, -ach, -gal | -wen, -aith, -een, -lys, -na |
| Finnish | -nen, -inen, -onen, -lainen, -ranta, -virta, -niemi, -koski, -maki, -salo | -la, -lahti, -jarvi, -joki, -saari, -vaara, -kyla, -vesi, -lampi, -linna | -mo, -kka, -po, -ni, -vo | -kki, -na, -ja, -vi, -tta |
| Spanish | -ez, -oz, -ero, -al, -edo, -ales, -ado, De, -ano, -illo | San, Santa, Villa, Rio, -ada, -illa, -ares, -osa, -ejo, -uela | -o, -ando, -on, -aro, -cio | -a, -ita, -ela, -inda, -encia |
| French | -eau, -ard, -in, -ier, -ot, -et, -aud, De, Du, Le | Mont, Saint, Val, -ville, -court, -ac, -igny, -ieres, -elle, -on | -ien, -aud, -ain, -ier, -ric | -ette, -ine, -elle, -anne, -ise |
| Basque | -aga, -eta, -etxea, -iturri, -barren, -garai, -zabal, -goitia, -berri, -ena | -mendi, -ibar, -herri, -ondo, -aran, -alde, -uri, -zelai, -tegi, -oste | -eko, -on, -ar, -ix, -ander | -ne, -txa, -are, -ane, -ixe |
| Turkish | -oglu, -er, -soy, -turk, -kan, -han, -kaya, -tash, -gil, -ji | -hisar, -kale, -koy, -pinar, -tepe, -su, -shehir, -ova, -bahche, -kent | -han, -jan, -alp, -er, -tekin | -nur, -gul, -ay, -su, -iye |
| Hebrew | Ben, Bar, -oni, -ani, -eli, -avi, -uri, -zion, -tov, -almi | Beit, Ramat, Kfar, Givat, Ein, Tel, -iya, -ona, -ayim, -on | -el, -yahu, -ram, -on, -adav | -a, -it, -at, -iya, -ela |
| Korean | -gung, -bo, -gal, -gong, -mun, -go, -bang, -jeon, -ssi, -ga | -san, -ju, -won, -do, -gang, -chun, -po, -ri, -sung, -dong | -ho, -jun, -seok, -hun, -sik | -hi, -mi, -ja, -suk, -ran |
| Luganda | -wanga, -kasa, -bula, -nja, -mba, -ggwa, -nyi, -zzi, -ga, -lwa | -pala, -saka, -yana, -tebbe, -kono, -yunga, -ddo, -rere, -gala, -nja | -ssa, -kasa, -ggwa, -ule, -nge | -kato, -boga, -wanga, -yiga, -bbi |
| Yoruba | -wale, -kunle, -tola, -dele, -bayo, -sanya, -yemi, -jobi, -femi, -bode | Ile, Oke, Odo, -kuta, -badan, -kiti, -shogbo, -mosho, -rin, -jebu | -wale, -tunde, -kunle, -segun, -dele | -ronke, -shade, -bisi, -lola, -funke |

Repair treats a prefix with a space or hyphen as a separate word.

## About and credits

Two separate pages, linked from the main screen and from each other:

- `apps/web/about.html` explains the settings, how names are made, how AI was used and where favorites are kept.
- `apps/web/credits.html` credits the name sources and links to their licenses. JMnedict and Wiktionary require it.

## Favorites

Local storage, one key, with a version number:

`{ version: 1, items: [{ id, text, settings, createdAt }] }`

The controls are saved under a second key, `{ version: 2, settings }`, without the locks and the seed. Version 1 had percents instead of slider amounts; they are converted on loading. The theme has a third key, `{ version: 1, theme }`. `public/theme.js` reads it before the page is drawn, so the wrong theme never flashes.

Wrap every read and write in try/catch. Broken data must never crash the page. Include a copy-all button, because clearing browser data deletes favorites.

## Open questions

- Should a result that matches a real name be hidden or marked?
