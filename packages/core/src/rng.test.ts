import { describe, expect, it } from "vitest";
import { createRng, pickWeighted } from "./rng";

describe("createRng", () => {
  it("repeats the same sequence for the same seed", () => {
    const a = createRng(42);
    const b = createRng(42);

    expect([a(), a(), a()]).toEqual([b(), b(), b()]);
  });
});

describe("pickWeighted", () => {
  it("follows the weights", () => {
    const rng = createRng(1);
    let hits = 0;

    for (let i = 0; i < 10_000; i++) {
      if (pickWeighted(["a", "b"], (x) => (x === "a" ? 3 : 1), rng) === "a") {
        hits++;
      }
    }

    expect(hits / 10_000).toBeCloseTo(0.75, 1);
  });

  it("never picks a zero weight", () => {
    const rng = createRng(2);

    for (let i = 0; i < 1_000; i++) {
      expect(pickWeighted(["a", "b"], (x) => (x === "a" ? 0 : 1), rng)).toBe("b");
    }

    expect(pickWeighted(["a"], () => 0, rng)).toBeUndefined();
  });
});
