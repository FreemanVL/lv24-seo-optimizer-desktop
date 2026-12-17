import { useEffect, useState } from "react";
import { useI18n } from "@/shared/i18n";

const themes = ["system", "light", "dark"] as const;
type Theme = (typeof themes)[number];
const storageKey = "lv24.theme";

export function normalizeTheme(value: unknown): Theme {
  return value === "light" || value === "dark" ? value : "system";
}

function readTheme(): Theme {
  try { return normalizeTheme(localStorage.getItem(storageKey)); }
  catch { return "system"; }
}

export function ThemePicker() {
  const { t } = useI18n();
  const [theme, setTheme] = useState<Theme>(readTheme);
  useEffect(() => {
    if (theme === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = theme;
    try { localStorage.setItem(storageKey, theme); } catch { /* session only */ }
  }, [theme]);
  return (
    <select className="theme-picker" aria-label={t("theme.label")}
      value={theme} onChange={(event) => setTheme(normalizeTheme(event.target.value))}>
      {themes.map((item) => <option key={item} value={item}>{t(`theme.${item}`)}</option>)}
    </select>
  );
}