import { parseArgs } from "node:util";
import {
  generateNames,
  GROUP_IDS,
  type GroupId,
  type Length,
  type LockedPart,
  type Mix,
  type NameType,
  type Sound,
} from "@namegen/core";
import { dataset } from "../index";

const HELP = `pnpm names --slavic 60 --japanese 40 [options]
  Groups: ${GROUP_IDS.join(", ")}
  --type     character, clan, place, word (default character)
  --length   short, medium, long (default medium)
  --sound    masculine, neutral, feminine (default neutral)
  --realism  0-100 (default 50)
  --lock     index:part, such as 0:mir; can be repeated
  --count    default 20
  --seed     default 1
  --plain    print only the names`;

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

const groupOptions = Object.fromEntries(
  GROUP_IDS.map((id) => [id, { type: "string", default: "0" }]),
) as Record<GroupId, { type: "string"; default: string }>;

function readOptions() {
  try {
    return parseArgs({
      options: {
        ...groupOptions,
        type: { type: "string", default: "character" },
        length: { type: "string", default: "medium" },
        sound: { type: "string", default: "neutral" },
        lock: { type: "string", multiple: true, default: [] },
        count: { type: "string", default: "20" },
        seed: { type: "string", default: "1" },
        realism: { type: "string", default: "50" },
        plain: { type: "boolean", default: false },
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
  if (percent[id] > 0 && !dataset.groups[id]) {
    fail(`There is no data for ${id} yet`);
  }
}

const locked: LockedPart[] = options.lock.map((lock) => {
  const [, index, text] = /^(\d+):([A-Za-z]+[ -]?)$/.exec(lock) ?? fail(`Can't read --lock ${lock}`);

  return { index: Number(index), text: text! };
});

const realism = toNumber("realism", options.realism);

if (realism > 100) {
  fail("--realism must be 100 or less");
}

const names = generateNames(dataset, {
  mix: Object.fromEntries(GROUP_IDS.map((id) => [id, percent[id] / 100])) as Mix,
  type: oneOf<NameType>("type", options.type, ["character", "clan", "place", "word"]),
  length: oneOf<Length>("length", options.length, ["short", "medium", "long"]),
  sound: oneOf<Sound>("sound", options.sound, ["masculine", "neutral", "feminine"]),
  realism,
  locked,
  seed: toNumber("seed", options.seed),
  count: toNumber("count", options.count),
});

const groups = (Object.keys(dataset.groups) as GroupId[]).filter((id) => dataset.groups[id]);

if (!options.plain) {
  console.log(`${"name".padEnd(18)} ${groups.map((id) => id.padStart(8)).join(" ")}  drift  edits  parts`);
}

for (const { text, parts, measuredMix, drift, edits } of names) {
  const shares = groups.map((id) => `${Math.round(measuredMix[id] * 100)}%`.padStart(8)).join(" ");
  const numbers = `${drift.toFixed(0).padStart(5)}  ${String(edits).padStart(5)}`;

  console.log(options.plain ? text : `${text.padEnd(18)} ${shares}  ${numbers}  ${parts.join(" + ")}`);
}
