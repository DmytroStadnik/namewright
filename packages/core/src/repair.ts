import { toUnits } from "./transform";
import type { Group, Rule } from "./types";

export type RepairOptions = {
  softRules: boolean;
  maxEdits: number;
  /** For each letter, a number that marks its part. */
  owners?: number[];
  /** Parts to leave alone as long as there is something else to fix. */
  locked?: ReadonlySet<number>;
};

export type Repaired = {
  text: string;
  edits: number;
  /** For each letter of the text, the mark of its part. */
  owners: number[];
  /** Still breaks a hard rule, for example because the edits ran out. */
  broken: boolean;
};

type Edit = { from: number; to: number; insert: string };

/** Every place where a rule applies, reduced to the letters it really changes. */
function findEdits(text: string, rule: Rule): Edit[] {
  return [...text.matchAll(new RegExp(rule.pattern, "g"))].flatMap((match) => {
    const at = new RegExp(rule.pattern, "y");

    at.lastIndex = match.index;

    const result = text.replace(at, rule.fix);
    let from = match.index;
    let to = match.index + match[0].length;
    let insert = result.slice(from, result.length - (text.length - to));

    while (from < to && insert !== "" && text[from] === insert[0]) {
      from++;
      insert = insert.slice(1);
    }

    while (from < to && insert !== "" && text[to - 1] === insert.at(-1)) {
      to--;
      insert = insert.slice(0, -1);
    }

    return from === to && insert === "" ? [] : [{ from, to, insert }];
  });
}

/** Whether an edit changes a locked part. Adding letters at its edge doesn't. */
function touchesLocked({ from, to }: Edit, owners: number[], locked: ReadonlySet<number>): boolean {
  if (from === to) {
    const before = owners[from - 1];

    return before !== undefined && before === owners[from] && locked.has(before);
  }

  return owners.slice(from, to).some((owner) => locked.has(owner));
}

export function breaksRules(text: string, group: Group): boolean {
  if (group.rules.some((rule) => rule.severity === "hard" && findEdits(text, rule).length > 0)) {
    return true;
  }

  let run = 0;

  for (const unit of toUnits(text)) {
    // A y, or a j after a consonant as in "bjorn", glides into the vowel and doesn't count.
    if (unit === "y" || (unit === "j" && run > 0)) {
      continue;
    }

    run = /[aeiou]/.test(unit) ? 0 : run + 1;

    if (run > group.maxCluster) {
      return true;
    }
  }

  const last = toUnits(text).at(-1) ?? "";

  return group.allowedFinals !== "any" && !/[aeiouy]/.test(last) && !group.allowedFinals.includes(last);
}

/** Applies a group's rules to one lowercase word, hard rules first, up to the edit limit. */
export function repairName(name: string, group: Group, options: RepairOptions): Repaired {
  const { softRules, maxEdits, locked = new Set<number>() } = options;
  let owners = options.owners ?? Array.from(name, () => -1);
  let text = name;
  let edits = 0;
  const hard = group.rules.filter((rule) => rule.severity === "hard");
  const soft = softRules ? group.rules.filter((rule) => rule.severity === "soft") : [];

  for (const rules of [hard, soft]) {
    while (edits < maxEdits) {
      const found = rules.flatMap((rule) => findEdits(text, rule));
      const edit = found.find((e) => !touchesLocked(e, owners, locked)) ?? found[0];

      if (!edit) {
        break;
      }

      const { from, to, insert } = edit;
      const owner = owners[from === to ? from - 1 : from] ?? owners[from] ?? -1;

      text = text.slice(0, from) + insert + text.slice(to);
      owners = [...owners.slice(0, from), ...Array.from(insert, () => owner), ...owners.slice(to)];
      edits++;
    }
  }

  return { text, edits, owners, broken: breaksRules(text, group) };
}
