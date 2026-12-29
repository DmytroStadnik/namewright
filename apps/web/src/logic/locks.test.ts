import { describe, expect, it } from "vitest";
import { fitLocks, isLocked, toggleLock } from "./locks";

const mir = { index: 0, text: "mir" };
const ko = { index: 1, text: "ko" };
const slav = { index: 2, text: "slav" };

describe("toggleLock", () => {
  it("adds a lock and keeps them in order", () => {
    expect(toggleLock([slav], mir)).toEqual([mir, slav]);
  });

  it("removes the same lock", () => {
    expect(toggleLock([mir, slav], mir)).toEqual([slav]);
  });

  it("replaces another lock in the same position", () => {
    const dan = { index: 0, text: "dan" };

    expect(toggleLock([mir, slav], dan)).toEqual([dan, slav]);
  });
});

it("isLocked needs the same text and position", () => {
  expect(isLocked([mir], { ...mir })).toBe(true);
  expect(isLocked([mir], { index: 1, text: "mir" })).toBe(false);
  expect(isLocked([mir], { index: 0, text: "dan" })).toBe(false);
});

it("fitLocks drops the locks a shorter name has no room for", () => {
  expect(fitLocks([mir, ko, slav], "short")).toEqual([mir, ko]);
  expect(fitLocks([mir, ko, slav], "medium")).toEqual([mir, ko, slav]);
});
