import { perGroup, type Affix, type GroupId } from "@namegen/core";

function only(group: GroupId, weight: number): Affix["weights"] {
  return perGroup({ [group]: weight });
}

/** The weights of one call add up to 1, so a longer list doesn't dominate. */
function affixSet(
  group: GroupId,
  texts: string[],
  use: Pick<Affix, "types" | "sound">,
): Affix[] {
  return texts.map((text) => {
    // Prefixes are written with their separator: "Dar ", "al-".
    const slot = /[ -]$/.test(text) ? "prefix" : "ending";

    return { text, slot, ...use, weights: only(group, 1 / texts.length) };
  });
}

type AffixTable = Record<"clan" | "place" | "masculine" | "feminine", string[]>;

const TABLES: Record<GroupId, AffixTable> = {
  slavic: {
    clan: ["ski", "enko", "chuk", "vich", "ko", "uk", "ak", "ek", "ik", "chak"],
    place: ["hrad", "pil", "iv", "itsa", "itse", "hora", "ava", "ovets", "brod", "nik"],
    masculine: ["mir", "slav", "dan", "bor", "rad"],
    feminine: ["mila", "slava", "ana", "yna", "ka"],
  },
  norse: {
    clan: ["son", "sen", "ing", "ung", "gard", "dottir", "berg", "lund", "strom", "kvist"],
    place: ["heim", "vik", "dal", "fjord", "borg", "nes", "stad", "by", "holm", "ey"],
    masculine: ["ulf", "ar", "mund", "grim", "bjorn"],
    feminine: ["dis", "hild", "run", "frid", "ny"],
  },
  japanese: {
    clan: ["moto", "mura", "saki", "shita", "naka", "da", "gawa", "hara", "guchi", "zawa"],
    place: ["yama", "kawa", "shima", "hama", "saka", "oka", "ura", "zaki", "tani", "hashi"],
    masculine: ["ro", "ta", "ki", "to", "suke"],
    feminine: ["ko", "mi", "ka", "na", "ne"],
  },
  anglosaxon: {
    clan: ["ing", "ling", "ingas", "kin", "wara", "sunu", "mann", "cynn", "folc", "theod"],
    place: ["ham", "ton", "burg", "ford", "wick", "ley", "worth", "stead", "bury", "mere"],
    masculine: ["wulf", "ric", "red", "wine", "bald"],
    feminine: ["gifu", "burg", "thryth", "flaed", "wen"],
  },
  latin: {
    clan: ["ius", "anus", "inus", "illus", "Gens ", "eius", "idius", "ienus", "onius", "ilius"],
    place: ["um", "ia", "ium", "Castra ", "Portus ", "etum", "entia", "ona", "Aquae ", "Forum "],
    masculine: ["us", "ius", "o", "ax", "or"],
    feminine: ["a", "ia", "illa", "ina", "ula"],
  },
  greek: {
    clan: ["ides", "ades", "idai", "adai", "eios", "iades", "ondas", "akes", "ikos", "aios"],
    place: ["polis", "os", "eia", "ia", "ene", "ion", "assos", "inthos", "ai", "issa"],
    masculine: ["os", "es", "on", "as", "eus"],
    feminine: ["e", "is", "eia", "ia", "ippe"],
  },
  arabic: {
    clan: ["al-", "Bani ", "Abu ", "Ibn ", "awi", "ani", "imi", "iri", "ari", "aidi"],
    place: ["Dar ", "Wadi ", "Bir ", "Jebel ", "iya", "ah", "ain", "at", "Ras ", "Qasr "],
    masculine: ["im", "ir", "id", "ud", "an"],
    feminine: ["a", "iya", "ima", "ina", "ada"],
  },
  celtic: {
    clan: ["Mac ", "Ap ", "Ui ", "Clan ", "agan", "igan", "ennan", "ellan", "och", "ach"],
    place: ["Caer ", "Dun ", "Loch ", "Glen ", "Inis ", "Llan ", "more", "wyn", "gorm", "dare"],
    masculine: ["an", "wyn", "or", "ach", "gal"],
    feminine: ["wen", "aith", "een", "lys", "na"],
  },
  finnish: {
    clan: ["nen", "inen", "onen", "lainen", "ranta", "virta", "niemi", "koski", "maki", "salo"],
    place: ["la", "lahti", "jarvi", "joki", "saari", "vaara", "kyla", "vesi", "lampi", "linna"],
    masculine: ["mo", "kka", "po", "ni", "vo"],
    feminine: ["kki", "na", "ja", "vi", "tta"],
  },
  spanish: {
    clan: ["ez", "oz", "ero", "al", "edo", "ales", "ado", "De ", "ano", "illo"],
    place: ["San ", "Santa ", "Villa ", "Rio ", "ada", "illa", "ares", "osa", "ejo", "uela"],
    masculine: ["o", "ando", "on", "aro", "cio"],
    feminine: ["a", "ita", "ela", "inda", "encia"],
  },
  french: {
    clan: ["eau", "ard", "in", "ier", "ot", "et", "aud", "De ", "Du ", "Le "],
    place: ["Mont ", "Saint ", "Val ", "ville", "court", "ac", "igny", "ieres", "elle", "on"],
    masculine: ["ien", "aud", "ain", "ier", "ric"],
    feminine: ["ette", "ine", "elle", "anne", "ise"],
  },
  basque: {
    clan: ["aga", "eta", "etxea", "iturri", "barren", "garai", "zabal", "goitia", "berri", "ena"],
    place: ["mendi", "ibar", "herri", "ondo", "aran", "alde", "uri", "zelai", "tegi", "oste"],
    masculine: ["eko", "on", "ar", "ix", "ander"],
    feminine: ["ne", "txa", "are", "ane", "ixe"],
  },
  turkish: {
    clan: ["oglu", "er", "soy", "turk", "kan", "han", "kaya", "tash", "gil", "ji"],
    place: ["hisar", "kale", "koy", "pinar", "tepe", "su", "shehir", "ova", "bahche", "kent"],
    masculine: ["han", "jan", "alp", "er", "tekin"],
    feminine: ["nur", "gul", "ay", "su", "iye"],
  },
  hebrew: {
    clan: ["Ben ", "Bar ", "oni", "ani", "eli", "avi", "uri", "zion", "tov", "almi"],
    place: ["Beit ", "Ramat ", "Kfar ", "Givat ", "Ein ", "Tel ", "iya", "ona", "ayim", "on"],
    masculine: ["el", "yahu", "ram", "on", "adav"],
    feminine: ["a", "it", "at", "iya", "ela"],
  },
  korean: {
    // Two-syllable surnames such as Namgung and Hwangbo, then "ssi" and "ga" for a family.
    clan: ["gung", "bo", "gal", "gong", "mun", "go", "bang", "jeon", "ssi", "ga"],
    place: ["san", "ju", "won", "do", "gang", "chun", "po", "ri", "sung", "dong"],
    masculine: ["ho", "jun", "seok", "hun", "sik"],
    feminine: ["hi", "mi", "ja", "suk", "ran"],
  },
  luganda: {
    clan: ["wanga", "kasa", "bula", "nja", "mba", "ggwa", "nyi", "zzi", "ga", "lwa"],
    place: ["pala", "saka", "yana", "tebbe", "kono", "yunga", "ddo", "rere", "gala", "nja"],
    masculine: ["ssa", "kasa", "ggwa", "ule", "nge"],
    feminine: ["kato", "boga", "wanga", "yiga", "bbi"],
  },
  yoruba: {
    clan: ["wale", "kunle", "tola", "dele", "bayo", "sanya", "yemi", "jobi", "femi", "bode"],
    place: ["Ile ", "Oke ", "Odo ", "kuta", "badan", "kiti", "shogbo", "mosho", "rin", "jebu"],
    masculine: ["wale", "tunde", "kunle", "segun", "dele"],
    feminine: ["ronke", "shade", "bisi", "lola", "funke"],
  },
};

export const affixes: Affix[] = (Object.entries(TABLES) as [GroupId, AffixTable][]).flatMap(
  ([group, { clan, place, masculine, feminine }]) => [
    ...affixSet(group, clan, { types: ["clan"] }),
    ...affixSet(group, place, { types: ["place"] }),
    ...affixSet(group, masculine, { types: ["character"], sound: "masculine" }),
    ...affixSet(group, feminine, { types: ["character"], sound: "feminine" }),
  ],
);
