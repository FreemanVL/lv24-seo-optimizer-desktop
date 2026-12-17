export const THEMES = ["system", "light", "dark"] as const;

export type Theme = (typeof THEMES)[number];

export const THEME_STORAGE_KEY = "lv24.theme";

type ThemeStorage = Pick<Storage, "getItem" | "setItem">;

interface ThemeRoot {
  dataset: { theme?: string };
}

function browserStorage(): ThemeStorage | null {
  try {
    return typeof localStorage === "undefined" ? null : localStorage;
  } catch {
    return null;
  }
}

/** Unknown or corrupted stored values fall back to the system preference. */
export function normalizeTheme(value: unknown): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

export function readStoredTheme(
  storage: ThemeStorage | null = browserStorage(),
): Theme {
  try {
    return normalizeTheme(storage?.getItem(THEME_STORAGE_KEY));
  } catch {
    return "system";
  }
}

export function persistTheme(
  theme: Theme,
  storage: ThemeStorage | null = browserStorage(),
): void {
  try {
    storage?.setItem(THEME_STORAGE_KEY, theme);
  } catch {
    // The selection still applies for the current session.
  }
}

export function applyTheme(
  theme: Theme,
  root: ThemeRoot | null = typeof document === "undefined"
    ? null
    : document.documentElement,
): void {
  if (!root) {
    return;
  }
  if (theme === "system") {
    delete root.dataset.theme;
  } else {
    root.dataset.theme = theme;
  }
}
