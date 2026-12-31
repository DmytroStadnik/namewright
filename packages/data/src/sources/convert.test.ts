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

  describe("Ukrainian", () => {
    check("slavic", ["UA"], [
      ["Зеленський", "zelensky"],
      ["Дем'яненко", "demyanenko"],
      ["Григорій", "hryhoriy"],
      ["Щербак", "shcherbak"],
      ["Хильчук", "khylchuk"],
      ["Їжакевич", "yizhakevych"],
      ["Мазґа", "mazga"],
      ["Розгон", "rozgon"],
      ["Shevchenko", "shevchenko"],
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

  describe("Anglo-Saxon and Gothic", () => {
    check("anglosaxon", ["ANG"], [
      ["Wulfþryþ", "wulfthryth"],
      ["Æþelræd", "aethelraed"],
      ["Cūðwine", "cuthwine"],
    ]);

    check("anglosaxon", ["GOT"], [
      ["𐍅𐌿𐌻𐍆𐌹𐌻𐌰", "wulfila"],
      ["𐌰𐌻𐌰𐍂𐌴𐌹𐌺𐍃", "alariks"],
    ]);
  });

  describe("Latin", () => {
    check("latin", ["LA"], [
      ["Volumnius", "volumnius"],
      ["Julius", "iulius"],
      ["Cæcilia", "caecilia"],
    ]);
  });

  describe("Greek", () => {
    check("greek", ["GRC"], [
      ["Ἀγαμέμνων", "agamemnon"],
      ["Ἀγχίσης", "anchises"],
      ["Ἡρακλῆς", "herakles"],
      ["Αἵμων", "haimon"],
      ["Ῥέα", "rhea"],
      ["Εὐρυδίκη", "eurydike"],
      ["Ψαμάθη", "psamathe"],
      ["Λουκᾶς", "loukas"],
    ]);
  });

  describe("Irish", () => {
    check("celtic", ["GA"], [
      ["Niamh", "niav"],
      ["Siobhán", "siovan"],
      ["Fionnghuala", "fionnguala"],
      ["McAllister", "macallister"],
    ]);
  });

  describe("Welsh", () => {
    check("celtic", ["CY"], [
      ["Gwladys", "guladys"],
      ["Gwyn", "gwyn"],
      ["Alawn", "alawn"],
    ]);
  });

  describe("Breton", () => {
    check("celtic", ["BR"], [
      ["Yec'hed", "yeched"],
      ["Koulmez", "koulmez"],
    ]);
  });

  describe("Finnish", () => {
    check("finnish", ["FI"], [
      ["Näätänen", "naatanen"],
      ["Väinö", "vaino"],
    ]);
  });

  describe("Spanish", () => {
    check("spanish", ["ES"], [
      ["Muñoz", "munyoz"],
      ["Crispín", "crispin"],
    ]);
  });

  describe("Basque", () => {
    check("basque", ["EU"], [
      ["Etxenike", "etxenike"],
      ["Urquiaga", "urkiaga"],
      ["Torrontegui", "torrontegi"],
      ["Echeverría", "etxeberria"],
      ["Usanariça", "usanariza"],
    ]);
  });

  describe("Turkish", () => {
    check("turkish", ["TR"], [
      ["Erdoğan", "erdogan"],
      ["Şüküfe", "shukufe"],
      ["Kırımlı", "kirimli"],
      ["Cevahir", "jevahir"],
      ["Çelik", "chelik"],
      ["İsmet", "ismet"],
    ]);
  });

  describe("French", () => {
    check("french", ["FR"], [
      ["Éloïse", "eloise"],
      ["François", "fransois"],
      ["Lebœuf", "leboeuf"],
      ["Moreau", "moreau"],
    ]);
  });

  describe("Hebrew", () => {
    check("hebrew", ["IL", "HE"], [
      ["Yitzhak", "yitzhak"],
      ["yitskhák", "yitzchak"],
      ["Jonathan", "yonatan"],
      ["Yossef", "yosef"],
      ["Navah", "nava"],
      ["d'rór", "dror"],
    ]);
  });

  describe("Korean", () => {
    check("korean", ["KR"], [
      ["정훈", "junghun"],
      ["현희", "hyunhi"],
      ["서연", "seoyeon"],
      ["석진", "seokjin"],
      ["철수", "chulsu"],
      ["은", "eun"],
      ["남궁", "namgung"],
    ]);
  });

  describe("Yoruba", () => {
    check("yoruba", ["YO"], [
      ["Ọṣuntokun", "oshuntokun"],
      ["Adéjọkẹ́", "adejoke"],
      ["Os\u0329un", "oshun"],
    ]);
  });

  describe("General", () => {
    check("slavic", ["UA"], [
      ["Šima", "shima"],
      ["Čedo", "chedo"],
      ["Ćiro", "chiro"],
      ["Žana", "zhana"],
      ["Zoë-Ann'a", "zoeanna"],
    ]);
  });

  it("reads accents written as separate characters", () => {
    expect(convertName("Kovač".normalize("NFD"), "slavic", "SK")).toBe("kovach");
  });
});
