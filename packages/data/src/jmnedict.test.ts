import { expect, it } from "vitest";
import { parseEntry } from "./jmnedict";

const entry = (keb: string, types: string[], det: string) =>
  `<entry>${keb && `<k_ele><keb>${keb}</keb></k_ele>`}<r_ele><reb>${keb ? "よみ" : "エルブルズ"}</reb></r_ele>` +
  `<trans>${types.map((t) => `<name_type>&${t};</name_type>`).join("")}<trans_det>${det}</trans_det></trans></entry>`;

it("reads given names, surnames and places", () => {
  expect(parseEntry(entry("泉", ["fem", "surname"], "Izumi"))).toEqual([
    { name: "Izumi", kind: "given", country: "JP" },
    { name: "Izumi", kind: "surname", country: "JP" },
  ]);
});

it.each([
  ["other types", entry("泉", ["company"], "Izumi")],
  ["several words", entry("泉川", ["place"], "Izumi (river)")],
  ["names in katakana", entry("", ["place"], "Elburz")],
  ["mixed katakana and kanji", entry("エルブルズ山脈", ["place"], "Elburz")],
])("skips %s", (_, xml) => {
  expect(parseEntry(xml)).toEqual([]);
});

it("keeps names with a single katakana", () => {
  expect(parseEntry(entry("井ノ上", ["surname"], "Inoue"))).toHaveLength(1);
});
