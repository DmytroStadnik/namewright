# Fantasy name generator

Builds fantasy names from short parts, blending Slavic, Norse, Japanese and Arabic sounds.

## Start

You need Node 22 or newer, pnpm and Claude Code.

1. In this folder, run:

   ```sh
   git init
   pnpm install
   pnpm check
   git add -A && git commit -m "Starter"
   ```

2. Download `JMnedict.xml.gz` (link in `packages/data/SOURCES.md`) into `packages/data/raw/`.
3. Run `claude`, then type `/step 1`.
4. Look at the sample output, ask for changes, approve, commit. Then run `/clear` and `/step 2`.

`docs/DESIGN.md` is the spec, `docs/STEPS.md` the plan, and `CLAUDE.md` the rules Claude Code follows.
