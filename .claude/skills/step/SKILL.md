---
name: step
description: Work through one numbered step of docs/STEPS.md
argument-hint: "[step number]"
disable-model-invocation: true
---

Do step $ARGUMENTS from `docs/STEPS.md`.

1. Read that step and the sections of `docs/DESIGN.md` it names.
2. Check that the earlier steps are done. If one isn't, say so and stop.
3. Give me a short plan and anything unclear, then wait for my go-ahead.
4. Implement it with tests.
5. Run `pnpm check` and the step's own checks. Report the real numbers, including any that miss the target.
6. Show me the sample output the step asks for.
7. Tick the step in `docs/STEPS.md` only after I approve the result. Don't start the next one.
