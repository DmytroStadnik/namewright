import { expect, it } from "vitest";
import { splitName } from "./split";

it.each([
  ["ana", "ana"],
  ["ivanov", "iva-nov"],
  ["petrovski", "pe-trov-ski"],
  ["kovalenko", "ko-va-len-ko"],
  ["mirkovich", "mir-ko-vich"],
  ["tatyana", "ta-tya-na"],
  ["sergey", "ser-gey"],
  ["dmitry", "dmi-try"],
])("splits Slavic %s into %s", (name, expected) => {
  expect(splitName(name, "slavic").join("-")).toBe(expected);
});

it.each([
  ["kenzou", "ken-zou"],
  ["kyoutarou", "kyou-ta-rou"],
  ["inoue", "ino-ue"],
  ["nikkou", "nik-kou"],
  ["natsumi", "na-tsu-mi"],
  ["etchuu", "et-chuu"],
  ["ryouko", "ryou-ko"],
])("splits Japanese %s into %s", (name, expected) => {
  expect(splitName(name, "japanese").join("-")).toBe(expected);
});

it.each([
  ["ashild", "as-hild"],
  ["eyvind", "ey-vind"],
  ["geirmund", "geir-mund"],
  ["thorbjorg", "thor-bjorg"],
  ["hallgils", "hall-gils"],
  ["bryndis", "bryn-dis"],
])("splits Norse %s into %s", (name, expected) => {
  expect(splitName(name, "norse").join("-")).toBe(expected);
});

it.each([
  ["maghribi", "magh-ri-bi"],
  ["haidar", "hai-dar"],
  ["hamza", "ham-za"],
  ["khadija", "kha-di-ja"],
  ["yahya", "yah-ya"],
])("splits Arabic %s into %s", (name, expected) => {
  expect(splitName(name, "arabic").join("-")).toBe(expected);
});

it.each([
  ["wulfthryth", "anglosaxon", "wulf-thryth"],
  ["aelfwine", "anglosaxon", "aelf-wi-ne"],
  ["volumnius", "latin", "vo-lum-ni-us"],
  ["quintilla", "latin", "quin-til-la"],
  ["aurelia", "latin", "au-re-lia"],
  ["agathokles", "greek", "aga-tho-kles"],
  ["eurydike", "greek", "eu-ry-di-ke"],
  ["gwenllian", "celtic", "gwen-llian"],
  ["virtanen", "finnish", "vir-ta-nen"],
  ["laaksonen", "finnish", "laak-so-nen"],
  ["rodrigo", "spanish", "ro-dri-go"],
  ["etxeberria", "basque", "etxe-be-rria"],
  ["yildirim", "turkish", "yil-di-rim"],
  ["ssekandi", "luganda", "sse-ka-ndi"],
  ["namboga", "luganda", "na-mbo-ga"],
  ["adegboye", "yoruba", "ade-gbo-ye"],
  ["moreau", "french", "mo-reau"],
  ["guerin", "french", "gue-rin"],
  ["montagnac", "french", "mon-ta-gnac"],
  ["royer", "french", "ro-yer"],
  ["avraham", "hebrew", "av-ra-ham"],
  ["yitzchak", "hebrew", "yitz-chak"],
  ["seoyeon", "korean", "seo-yeon"],
  ["junghun", "korean", "jung-hun"],
  ["yungae", "korean", "yung-ae"],
  ["ingwan", "korean", "ing-wan"],
] as const)("splits %s (%s) into %s", (name, group, expected) => {
  expect(splitName(name, group).join("-")).toBe(expected);
});

it("handles names without vowels", () => {
  expect(splitName("krk", "slavic")).toEqual(["krk"]);
});
