import { describe, expect, it } from "vitest";
import {
  THEME_STORAGE_KEY,
  THEMES,
  applyTheme,
  normalizeTheme,
  persistTheme,
  readStoredTheme,
} from "./theme";

function memoryStorage(seed: Record<string, string> = {}) {
  const data = new Map(Object.entries(seed));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => {
      data.set(key, value);
    },
  };
}

describe("theme preference", () => {
  it("normalizes stored values and falls back to system", () => {
    expect(THEMES).toEqual(["system", "light", "dark"]);
    expect(normalizeTheme("light")).toBe("light");
    expect(normalizeTheme("dark")).toBe("dark");
    expect(normalizeTheme("system")).toBe("system");
    expect(normalizeTheme("sepia")).toBe("system");
    expect(normalizeTheme(null)).toBe("system");
  });

  it("reads, persists and survives storage failures", () => {
    const storage = memoryStorage({ [THEME_STORAGE_KEY]: "dark" });
    expect(readStoredTheme(storage)).toBe("dark");
    persistTheme("light", storage);
    expect(storage.data.get(THEME_STORAGE_KEY)).toBe("light");
    expect(readStoredTheme(null)).toBe("system");
    expect(() => persistTheme("dark", null)).not.toThrow();
  });

  it("applies explicit themes and removes the override for system", () => {
    const root = { dataset: {} as { theme?: string } };
    applyTheme("light", root);
    expect(root.dataset.theme).toBe("light");
    applyTheme("dark", root);
    expect(root.dataset.theme).toBe("dark");
    applyTheme("system", root);
    expect(root.dataset.theme).toBeUndefined();
    expect(() => applyTheme("dark", null)).not.toThrow();
  });
});
