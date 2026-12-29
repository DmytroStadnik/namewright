import { expect, it } from "vitest";
import { createRng } from "./rng";
import { applyTransformation, transformPart, type Transformation } from "./transform";

const results = (text: string, kind: Transformation) => {
  const rng = createRng(1);

  return new Set(Array.from({ length: 200 }, () => applyTransformation(text, kind, rng)));
};

it("reverses a part but keeps letter pairs together", () => {
  expect(results("vich", "reverse")).toEqual(new Set(["chiv"]));
  expect(results("nov", "reverse")).toEqual(new Set(["von"]));
});

it("swaps one consonant for a related one", () => {
  expect(results("kar", "consonant")).toEqual(new Set(["gar", "kal"]));
  expect(results("cha", "consonant")).toEqual(new Set(["cha"]));
});

it("changes one vowel and never doubles its neighbour", () => {
  expect(results("ko", "vowel")).toEqual(new Set(["ka", "ke", "ki", "ku"]));
  expect(results("kai", "vowel")).toEqual(new Set(["kei", "koi", "kui", "kae", "kao", "kau"]));
  expect(results("krk", "vowel")).toEqual(new Set(["krk"]));
});

it("uses all three", () => {
  const rng = createRng(1);
  const seen = new Set(Array.from({ length: 200 }, () => transformPart("ka", rng)));

  expect(seen).toEqual(new Set(["ke", "ki", "ko", "ku", "ga", "ak"]));
});
