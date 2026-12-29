/** The part of localStorage the app uses, so tests can pass their own. */
export type Store = Pick<Storage, "getItem" | "setItem">;

/** Browsers can throw on merely touching localStorage, for example when it is blocked. */
export function browserStore(): Store | undefined {
  try {
    return window.localStorage;
  } catch {
    return undefined;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** Reads a JSON object. Missing or broken data gives undefined. */
export function readRecord(
  store: Store | undefined,
  key: string,
): Record<string, unknown> | undefined {
  try {
    const value: unknown = JSON.parse(store?.getItem(key) ?? "null");

    return isRecord(value) ? value : undefined;
  } catch {
    return undefined;
  }
}

/** Returns false if the browser refused to save. */
export function writeRecord(store: Store | undefined, key: string, value: object): boolean {
  try {
    if (!store) {
      return false;
    }

    store.setItem(key, JSON.stringify(value));

    return true;
  } catch {
    return false;
  }
}
