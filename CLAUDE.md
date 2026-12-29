# Namewright

Personal browser tool. It builds fantasy names from 2-4 letter parts, blends language groups by percentage, then repairs combinations that don't fit.

- Full spec: `docs/DESIGN.md`. Read the relevant section before changing generation, scoring, repair or data.
- Work plan: `docs/STEPS.md`. Do one step at a time and stop at its end.

## Stack

React, TypeScript, Vite, Vitest, pnpm workspaces. Static site on Render. No NestJS, Neon or any backend in version 1.

- `packages/core`: generator, scorer, repair. Pure TypeScript.
- `packages/data`: source lists, build script, generated JSON.
- `apps/web`: interface.

## Commands

- `pnpm dev`: run the site locally
- `pnpm test`: run tests
- `pnpm lint:fix`: fix formatting and code style. `pnpm lint` only reports.
- `pnpm check`: type-check, lint, test and build. Must pass before a step is done.

## Rules

- `core` never imports React, Node APIs or `@namegen/data`. The dataset is passed in.
- All randomness goes through the seeded `Rng` in `core`. Never call `Math.random` in `core`. The same settings and seed must give the same names.
- Every name is a blend. The percentages never split the list into groups.
- Repair must not erase the blend. Respect the edit and drift limits in the spec.
- Generated names contain only a-z letters, plus a space or hyphen from a prefix such as "Dar" or "al-".
- Keep all tuning numbers in `packages/core/src/config.ts`.
- Never edit files in `packages/data/generated` by hand. Change the script and rebuild.
- Never use the `philipperemy/name-dataset` data or package. It comes from a Facebook data leak.
- Record every new source and its license in `packages/data/SOURCES.md`.
- Ask before adding a runtime dependency.
- ESLint also does the formatting, so don't add Prettier. The style is in `eslint.config.js`.
- `typescript` in the root `package.json` is version 6, because ESLint needs it. `tsc` is version 7, from `@typescript/native`.

## Checking quality

Passing tests don't show that names sound good. After any change to data, picking, scoring or repair, print 20 sample names for 100% Slavic, 100% Japanese and 60/40, and show them to me.
