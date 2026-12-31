import type { GroupId } from "@namegen/core";
import { describe, expect, it } from "vitest";
import { groupRules } from "./rules";

function applyHard(name: string, group: GroupId): string {
  return groupRules[group].rules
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

it("Arabic rules replace p and open a cluster at the start", () => {
  expect(applyHard("paruk", "arabic")).toBe("baruk");
  expect(applyHard("mbarek", "arabic")).toBe("mibarek");
  expect(applyHard("ghrib", "arabic")).toBe("ghirib");

  for (const name of ["ghazi", "khalid", "yahya", "hamza"]) {
    expect(applyHard(name, "arabic")).toBe(name);
  }
});

it.each([
  ["zhivko", "celtic", "sivko"],
  ["wamek", "finnish", "vameki"],
  ["stefan", "spanish", "estefan"],
  ["vachiph", "basque", "batxif"],
  ["bjorn", "turkish", "bijorn"],
  ["mirslav", "luganda", "mirusulava"],
  ["borstka", "yoruba", "borisitika"],
  ["washkhir", "french", "vachcir"],
  ["thorwaph", "hebrew", "torvaf"],
  ["vladimir", "korean", "beuladimil"],
  ["stefan", "korean", "seutepan"],
] as const)("change %s to fit %s", (name, group, expected) => {
  expect(applyHard(name, group)).toBe(expected);
});

it.each([
  ["virtanen", "finnish"],
  ["sanchez", "spanish"],
  ["ssekandi", "luganda"],
  ["nkwanga", "luganda"],
  ["ogunbiyi", "yoruba"],
  ["adegboye", "yoruba"],
  ["olushola", "yoruba"],
  ["philippe", "french"],
  ["beauchamp", "french"],
  ["yitzchak", "hebrew"],
  ["shlomo", "hebrew"],
  ["seokjin", "korean"],
  ["hwangbo", "korean"],
  ["gwangho", "korean"],
  ["kkotnim", "korean"],
] as const)("leave %s alone in %s", (name, group) => {
  expect(applyHard(name, group)).toBe(name);
});

it("Norse rules replace zh", () => {
  expect(applyHard("zhorgrim", "norse")).toBe("sorgrim");
});

it("Slavic rules replace th and w", () => {
  expect(applyHard("thorwald", "slavic")).toBe("torvald");
});
