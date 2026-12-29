import { GENERATE_CONFIG, type Length, type LockedPart } from "@namegen/core";

export function isLocked(locked: readonly LockedPart[], { index, text }: LockedPart): boolean {
  return locked.some((lock) => lock.index === index && lock.text === text);
}

/** Locks a part, or unlocks it if it was locked. Each position holds one lock at most. */
export function toggleLock(locked: readonly LockedPart[], part: LockedPart): LockedPart[] {
  const others = locked.filter((lock) => lock.index !== part.index);

  if (isLocked(locked, part)) {
    return others;
  }

  return [...others, part].sort((a, b) => a.index - b.index);
}

/** A shorter name has no room for the last locks. */
export function fitLocks(locked: readonly LockedPart[], length: Length): LockedPart[] {
  return locked.filter((lock) => lock.index < GENERATE_CONFIG.partCount[length]);
}
