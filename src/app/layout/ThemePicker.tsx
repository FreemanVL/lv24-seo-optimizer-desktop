import { useEffect, useState } from "react";
import { useI18n } from "@/shared/i18n";
import {
  THEMES,
  applyTheme,
  normalizeTheme,
  persistTheme,
  readStoredTheme,
  type Theme,
} from "./theme";

export function ThemePicker() {
  const { t } = useI18n();
  const [theme, setTheme] = useState<Theme>(readStoredTheme);
  useEffect(() => {
    applyTheme(theme);
    persistTheme(theme);
  }, [theme]);
  return (
    <select
      className="theme-picker"
      aria-label={t("theme.label")}
      data-testid="theme-picker"
      value={theme}
      onChange={(event) => setTheme(normalizeTheme(event.target.value))}
    >
      {THEMES.map((item) => (
        <option key={item} value={item}>
          {t(`theme.${item}`)}
        </option>
      ))}
    </select>
  );
}
