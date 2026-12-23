import type { GroupId } from "@namegen/core";
import { describe, expect, it } from "vitest";
import { convertName, OLD_NORSE } from "./convert";

function check(group: GroupId, countries: string[], cases: [string, string][]) {
  for (const country of countries) {
    it.each(cases)(`${country}: %s -> %s`, (name, expected) => {
      expect(convertName(name, group, country)).toBe(expected);
    });
  }
}

describe("convertName", () => {
  describe("Polish", () => {
    check("slavic", ["PL"], [
      ["Tomasz", "tomash"],
      ["Czesław", "cheslav"],
      ["Grzegorz", "gzhegozh"],
      ["Żaneta", "zhaneta"],
      ["Wojciech", "voyciekh"],
      ["Jacek", "yatsek"],
      ["Marcin", "marcin"],
    ]);
  });
  describe("Czech and Slovak", () => {
    check("slavic", ["CZ", "SK"], [
      ["Vojtěch", "voytekh"],
      ["Jiří", "yiri"],
      ["Vincent", "vintsent"],
      ["Matouš", "matoush"],
    ]);
  });
  describe("South Slavic", () => {
    check("slavic", ["HR", "BA", "SI", "RS", "ME"], [
      ["Marija", "mariya"],
      ["Danica", "danitsa"],
      ["Đorđević", "dzhordzhevich"],
      ["Kovač", "kovach"],
    ]);
  });
  describe("Macedonian", () => {
    check("slavic", ["MK"], [
      ["Trajcevski", "traychevski"],
      ["Đorđi", "dzhordzhi"],
      ["Snezana", "snezana"],
    ]);
  });
  describe("Belarusian", () => {
    check("slavic", ["BY"], [
      ["Maryja", "maryya"],
      ["Michail", "mikhail"],
      ["Ivanoŭ", "ivanov"],
    ]);
  });
  describe("Japanese keeps long vowels", () => {
    check("japanese", ["JP"], [
      ["Kenzō", "kenzou"],
      ["Kenzou", "kenzou"],
      ["Yūko", "yuuko"],
      ["En'ichi", "enichi"],
    ]);
  });
  describe("Norse", () => {
    check("norse", ["IS", "NO"], [
      ["Þór", "thor"],
      ["Guðrún", "gudrun"],
      ["Æsa", "aesa"],
      ["Bjørn", "bjorn"],
      ["Einar", "einar"],
    ]);
    check("norse", [OLD_NORSE], [
      ["Einarr", "einar"],
      ["Sigurðr", "sigurd"],
      ["Ivar", "ivar"],
    ]);
  });
  describe("Icelandic", () => {
    check("norse", ["IS"], [
      ["Eymundur", "eymund"],
      ["Þórður", "thord"],
      ["Gunnar", "gunnar"],
    ]);
  });
  describe("Arabic", () => {
    check("arabic", ["AR"], [
      ["Al-Asir", "asir"],
      ["As-Samaraʾi", "samarai"],
      ["Souad", "suad"],
      ["Khalīl", "khalil"],
      ["Asʻad", "asad"],
      ["Alya", "alya"],
    ]);
  });
  describe("General", () => {
    check("slavic", ["RU"], [
      ["Šima", "shima"],
      ["Čedo", "chedo"],
      ["Ćiro", "chiro"],
      ["Žana", "zhana"],
      ["Zoë-Ann'a", "zoeanna"],
    ]);
  });
  it("reads accents written as separate characters", () => {
    expect(convertName("Kovač".normalize("NFD"), "slavic", "RS")).toBe("kovach");
  });
});
