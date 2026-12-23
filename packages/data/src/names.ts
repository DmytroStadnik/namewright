import { parseArgs } from "node:util";
import {
  buildCandidates,
  GROUP_IDS,
  type Length,
  type LockedPart,
  type Mix,
  type NameType,
  type Sound,
} from "@namegen/core";
import { dataset } from "./index";

const HELP = `pnpm names --slavic 60 --japanese 40 [options]
  --type     character, clan, place, word (default character)
  --length   short, medium, long (default medium)
  --sound    masculine, neutral, feminine (default neutral)
  --lock     index:part, such as 0:mir; can be repeated
  --count    default 20
  --seed     default 1
  --parts    show the parts of each name`;

function fail(message: string): never {
  console.error(`${message}\n\n${HELP}`);
  process.exit(1);
}

function oneOf<T extends string>(option: string, value: string, allowed: readonly T[]): T {
  return allowed.find((item) => item === value) ?? fail(`--${option} must be ${allowed.join(", ")}`);
}

function toNumber(option: string, value: string): number {
  const number = Number(value);
  if (value.trim() === "" || !Number.isInteger(number) || number < 0) {
    fail(`--${option} must be a whole number, 0 or more`);
  }
  return number;
}

function readOptions() {
  try {
    return parseArgs({
      options: {
        slavic: { type: "string", default: "0" },
        norse: { type: "string", default: "0" },
        japanese: { type: "string", default: "0" },
        arabic: { type: "string", default: "0" },
        type: { type: "string", default: "character" },
        length: { type: "string", default: "medium" },
        sound: { type: "string", default: "neutral" },
        lock: { type: "string", multiple: true, default: [] },
        count: { type: "string", default: "20" },
        seed: { type: "string", default: "1" },
        parts: { type: "boolean", default: false },
        help: { type: "boolean", default: false },
      },
    }).values;
  } catch (error) {
    return fail(error instanceof Error ? error.message : String(error));
  }
}

const options = readOptions();
if (options.help) {
  console.log(HELP);
  process.exit(0);
}

const percent = Object.fromEntries(GROUP_IDS.map((id) => [id, toNumber(id, options[id])])) as Mix;
if (GROUP_IDS.reduce((sum, id) => sum + percent[id], 0) !== 100) {
  fail("The group percentages must add up to 100");
}
for (const id of GROUP_IDS) {
  if (percent[id] > 0 && !dataset.groups[id]) fail(`There is no data for ${id} yet`);
}

const locked: LockedPart[] = options.lock.map((lock) => {
  const [, index, text] = /^(\d+):([a-z]+)$/.exec(lock) ?? fail(`Can't read --lock ${lock}`);
  return { index: Number(index), text: text! };
});

const names = buildCandidates(dataset, {
  mix: Object.fromEntries(GROUP_IDS.map((id) => [id, percent[id] / 100])) as Mix,
  type: oneOf<NameType>("type", options.type, ["character", "clan", "place", "word"]),
  length: oneOf<Length>("length", options.length, ["short", "medium", "long"]),
  sound: oneOf<Sound>("sound", options.sound, ["masculine", "neutral", "feminine"]),
  realism: 50,
  locked,
  seed: toNumber("seed", options.seed),
  count: toNumber("count", options.count),
});

for (const { text, parts } of names) {
  console.log(options.parts ? `${text.padEnd(18)} ${parts.join(" + ")}` : text);
}
