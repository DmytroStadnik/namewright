# Steps

Run each one in Claude Code with `/step 1`, `/step 2` and so on. Steps 1-4 use only Slavic and Japanese.

## [x] 1. Data for Slavic and Japanese

Spec: Data.

- Write `packages/data/src/build.ts`, run by a new root script `pnpm data:build`.
- Read `raw/slavic.csv` and `raw/japanese.csv`. If `raw/JMnedict.xml` or `raw/JMnedict.xml.gz` exists, add its given names, surnames and place names. Stream it, because it is large.
- Also read `raw/arabic.csv` and `raw/norse.csv`, but only to find shared names.
- Implement the spelling conversion with a test for every row of its table.
- Hold back 20% of the names for step 3, chosen with a fixed seed. Never use them for parts or triples.
- Write one JSON file per group to `generated/`, and merge them into a `Dataset` in `src/index.ts`.
- Write the affixes and repair rules by hand in `src/affixes.ts` and `src/rules.ts`.

Done when: rebuilding gives identical files, and each group has at least 100 parts. If a group falls short, tell me before lowering the threshold.
Show me: names and parts per group, the 40 most common parts for each, and 20 example splits.

## [x] 2. Picking and joining

Spec: Generation pipeline, Controls.

- Implement picking, joining, length, name type, sound and locked parts in `core`.
- Add `pnpm names`, for example `pnpm names --slavic 60 --japanese 40 --type character --count 20 --seed 1`.

Done when: tests cover repeatable seeds, part counts, locked parts and the a-z rule.
Show me: 20 names each for 100% Slavic, 100% Japanese and 60/40.

## [x] 3. Scoring

Spec: Scoring.

- Implement scoring and find the sharpening value `k` by calibration.
- Add `pnpm eval`, which scores the held-back names.

Done when: at least 85% of held-back names in each group score highest for their own group, and the average own-group share is at least 80%.
Show me: both numbers per group and the 10 worst misses. Don't change the held-back set to reach the target.

## [x] 4. Repair and ranking

Spec: Repair, Realism, Generation pipeline.

- Implement repair, the realism ranges, the drift filter, near-duplicate removal and ranking.
- Add measured mix, drift and edits to the `pnpm names` output.

Done when: `kastmori` with Japanese strongest and at least 2 edits allowed becomes `kasutomori`; no name goes over its edit or drift limit; and a 60/40 mix returns 10 names for at least 95 of 100 seeds.
Show me: 20 names at realism 10, 50 and 90 for 60/40, with their numbers.

## [x] 5. Interface

Spec: Controls, Favorites.

- Build the single screen. It must work on a phone.
- Linked sliders: moving one rescales the others in proportion, and the total is always exactly 100%.
- Show only the groups that have data.
- Tapping a part locks it. Add reroll, copy, star, a favorites list and copy all.

Done when: tests cover the slider logic and loading missing, broken or old favorites.
Show me: the running page.

## [x] 6. Norse and Arabic

Spec: Data, Repair.

- Repeat steps 1-4 for Norse, then Arabic. The seed files are too small, so agree on more names with me first (see `packages/data/SOURCES.md`).

Done when: the checks from steps 1, 3 and 4 pass for all four groups.
Show me: 20 names for each group at 100%, and 20 for an even four-way mix.

## [ ] 7. Deploy

- Check `render.yaml` against the current Render docs, then walk me through connecting the repository. I have little DevOps experience.
- If the site will be public, add an About page with the credits from `packages/data/SOURCES.md`.

## [x] 8. Latin, Greek and Anglo-Saxon

Spec: Data, Scoring, Repair, Controls. Done before step 7.

- Add the three groups with names from Wiktionary (`pnpm data:fetch latin greek anglosaxon`).
- Test Anglo-Saxon against Norse first, by cross-validation. If the pair misses its targets, stop and tell me.
- Keep Greek names out of the Latin list.
- Show only the groups in the mix, up to four, each with a remove button, and a menu to add one. The page must still fit in 800 x 600 without scrolling.
- Add the new sources to `packages/data/SOURCES.md` and the credits page.

Done when: every pair of groups reaches the scoring targets, and each group at 100% fills its list.
Show me: 20 names for each new group at 100%, and some blends.
