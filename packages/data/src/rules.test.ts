import { describe, expect, it } from "vitest";
import { groupRules } from "./rules";

function applyHard(name: string, group: "slavic" | "japanese"): string {
  return groupRules[group]!.rules
    .filter((rule) => rule.severity === "hard")
    .reduce((text, rule) => text.replace(new RegExp(rule.pattern, "g"), rule.fix), name);
}

describe("Japanese rules", () => {
  it.each([
    ["kastmori", "kasutomori"],
    ["lina", "rina"],
    ["mirkovich", "mirukovichu"],
    ["dragomir", "doragomiru"],
    ["mykola", "mikora"],
  ])("turn %s into %s", (name, expected) => {
    expect(applyHard(name, "japanese")).toBe(expected);
  });

  it.each(["kenzou", "nikkou", "natsumi", "etchuu", "kyouko", "shinji", "junya"])(
    "leave %s alone",
    (name) => expect(applyHard(name, "japanese")).toBe(name),
  );
});

it("Slavic rules replace th and w", () => {
  expect(applyHard("thorwald", "slavic")).toBe("torvald");
});
